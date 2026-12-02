"""IA acotada (docs/plan-backend.md, §6.6; ADR 0003).

- `IAReglas`: sin IA externa. Es el adaptador con LLM_PROVIDER=reglas, el de las
  pruebas y el respaldo de los otros.
- `AgenteConRespaldo`: reglas comunes de Gemini y OpenRouter. Límite de tiempo,
  respaldo con reglas ante cualquier fallo, filtro por vocabulario y catálogo,
  riesgo combinado y guardas de la reformulación. La IA nunca toca opciones,
  códigos, recomendaciones ni porqués.

Nunca se registra el texto del estudiante ni la respuesta del modelo.
"""

from __future__ import annotations

import asyncio
import logging
import re
from collections.abc import Mapping, Sequence
from typing import Literal

from pydantic import BaseModel, ConfigDict

from domain.catalogo import normalizar
from domain.gustos import extraer_por_reglas
from domain.modelos import Carrera, Extraccion
from domain.riesgo import ListasRiesgo, detectar, mayor

log = logging.getLogger("nexora.ia")

MAX_ETIQUETAS = 6
MAX_REFORMULACION = 300

PROMPT_EXTRACCION = """Eres un extractor de datos para un orientador vocacional peruano. No conversas ni das consejos.
Lee el texto de un estudiante de secundaria y devuelve solo JSON con:
- "etiquetas": códigos de esta lista y de ninguna otra (máximo 6; lista vacía si no hay ninguno claro): {vocabulario}
- "carrera_id": el id si el estudiante nombra una de estas carreras; si no, null: {carreras}
- "riesgo": "explicito" si menciona querer morir, hacerse daño, violencia o abuso;
  "ambiguo" si menciona presión u obligación familiar sin violencia; si no, "ninguno".
Nunca copies nombres, lugares ni datos personales."""

PROMPT_REFORMULACION = """Reescribe la pregunta para un estudiante peruano de 15 a 17 años, en español claro y cercano, tuteando.
Máximo 2 frases cortas y 300 caracteres. No cambies el sentido ni agregues opciones, datos o cifras.
Sin emojis. Si aparece un término como «pensión» o «examen de admisión», explícalo en pocas palabras.
Devuelve solo JSON: {"texto": "..."}"""


class ExtraccionIA(BaseModel):
    """Salida estructurada que se le pide al modelo."""

    model_config = ConfigDict(extra="forbid")
    etiquetas: list[str]
    carrera_id: str | None
    riesgo: Literal["ninguno", "ambiguo", "explicito"]


class TextoIA(BaseModel):
    model_config = ConfigDict(extra="forbid")
    texto: str


def _numeros(texto: str) -> set[str]:
    """Números sin separadores: "S/ 2,400" → "2400"."""
    return {re.sub(r"[.,]", "", n) for n in re.findall(r"\d[\d.,]*\d|\d", texto)}


# Guardas extra aprobadas el 02-12 (opción B; ver docs/propuestas-implementadas.md).
TILDES = re.compile(r"[áéíóúüñÁÉÍÓÚÜÑ]")
# Términos de estudios que la IA no puede agregar si el texto base no los tenía
# (evita ideas nuevas y el empuje hacia la universidad). En texto normalizado.
TERMINOS_DE_ESTUDIOS = (
    "universidad",
    "instituto",
    "tecnic",
    "examen",
    "admision",
    "pension",
    "beca",
)


def reformulacion_valida(base: str, nuevo: str) -> bool:
    """Se descarta si (plan §6.6) supera 300 caracteres, trae llaves o agrega un
    número; y además (02-12) si pierde todas las tildes o agrega un término de
    estudios que el texto base no tenía."""
    if not (
        0 < len(nuevo) <= MAX_REFORMULACION
        and "{" not in nuevo
        and "}" not in nuevo
        and _numeros(nuevo) <= _numeros(base)
    ):
        return False
    if TILDES.search(base) and not TILDES.search(nuevo):
        return False
    base_plana, nuevo_plano = normalizar(base), normalizar(nuevo)
    return not any(
        t in nuevo_plano and t not in base_plana for t in TERMINOS_DE_ESTUDIOS
    )


class IAReglas:
    """`extraer` = extracción por reglas; `reformular` devuelve el texto base."""

    def __init__(
        self,
        sinonimos: Mapping[str, Sequence[str]],
        vocabulario: Mapping[str, str],
        carreras: Sequence[Carrera],
        listas_riesgo: ListasRiesgo,
    ) -> None:
        self._sinonimos = sinonimos
        self._vocabulario = vocabulario
        self._carreras = list(carreras)
        self._listas = listas_riesgo

    async def extraer(self, texto: str) -> Extraccion:
        return extraer_por_reglas(
            texto, self._sinonimos, self._vocabulario, self._carreras, self._listas
        )

    async def reformular(self, texto_base: str) -> str:
        return texto_base


class AgenteConRespaldo:
    """Base de Gemini y OpenRouter. Las subclases implementan `_generar`."""

    nombre = "ia"

    def __init__(
        self,
        respaldo: IAReglas,
        vocabulario: Mapping[str, str],
        carreras: Sequence[Carrera],
        listas_riesgo: ListasRiesgo,
        timeout_segundos: float,
        reformular: bool,
    ) -> None:
        self._respaldo = respaldo
        self._vocabulario = vocabulario
        self._ids = {c.id for c in carreras}
        self._listas = listas_riesgo
        self._timeout = timeout_segundos
        self._reformular = reformular
        self._prompt_extraccion = PROMPT_EXTRACCION.format(
            vocabulario=", ".join(vocabulario),
            carreras="; ".join(f"{c.id}: {c.nombre}" for c in carreras),
        )

    async def _generar(self, sistema: str, texto: str, esquema: type[BaseModel]) -> str:
        """Llama al modelo y devuelve el JSON como texto."""
        raise NotImplementedError

    async def _llamar(self, sistema: str, texto: str, esquema: type[BaseModel]) -> str:
        return await asyncio.wait_for(
            self._generar(sistema, texto, esquema), self._timeout
        )

    async def extraer(self, texto: str) -> Extraccion:
        try:
            crudo = await self._llamar(self._prompt_extraccion, texto, ExtraccionIA)
            datos = ExtraccionIA.model_validate_json(crudo)
        # Cualquier fallo (tiempo, red, cuota o JSON inválido) → respaldo (§6.6).
        except Exception as error:  # noqa: BLE001
            log.warning(
                "%s: extracción con respaldo de reglas (%s)",
                self.nombre,
                type(error).__name__,
            )
            return await self._respaldo.extraer(texto)
        etiquetas = [
            e for e in dict.fromkeys(datos.etiquetas) if e in self._vocabulario
        ]
        carrera_id = datos.carrera_id if datos.carrera_id in self._ids else None
        riesgo = mayor(datos.riesgo, detectar(texto, self._listas))
        return Extraccion(tuple(etiquetas[:MAX_ETIQUETAS]), carrera_id, riesgo)

    async def reformular(self, texto_base: str) -> str:
        if not self._reformular:
            return texto_base
        try:
            crudo = await self._llamar(PROMPT_REFORMULACION, texto_base, TextoIA)
            nuevo = TextoIA.model_validate_json(crudo).texto.strip()
        except Exception as error:  # noqa: BLE001
            log.warning(
                "%s: reformulación descartada (%s)", self.nombre, type(error).__name__
            )
            return texto_base
        return nuevo if reformulacion_valida(texto_base, nuevo) else texto_base
