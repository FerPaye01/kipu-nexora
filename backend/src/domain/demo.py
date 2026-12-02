"""Perfil de demo → Perfil del dominio (docs/plan-backend.md, §7.1).

Las etiquetas las calcula quien llama (extractor por reglas o IA). Aquí van las
reglas por palabras de la preferencia y la preocupación, que se buscan como
subcadena en texto normalizado (minúsculas, sin tildes).
"""

from __future__ import annotations

import re
from collections.abc import Iterable, Mapping

from domain.catalogo import normalizar
from domain.modelos import Ambicion, Nota, Perfil, PerfilDemo

PALABRAS_AMBICION: tuple[tuple[Ambicion, tuple[str, ...]], ...] = (
    ("trabajar_pronto", ("corta", "pronto", "rapido", "tecnic")),
    ("formarme_mas", ("universidad", "larga")),
)

PALABRAS_PREOCUPACION: dict[str, tuple[str, ...]] = {
    "costo": ("caro", "pagar", "costo", "pension"),
    "ciudad": ("ciudad", "mudar"),
    "tiempo": ("pronto", "tiempo", "demorar"),
    "familia": ("papa", "mama", "familia", "padres"),
    "equivocarme": ("equivoc", "elegir mal"),
    "notas": ("nota",),
}


def ambicion_desde_preferencia(preferencia: str) -> Ambicion:
    texto = normalizar(preferencia)
    for ambicion, palabras in PALABRAS_AMBICION:
        if any(palabra in texto for palabra in palabras):
            return ambicion
    return "no_se"


# Palabras completas (aprobado el 02-12): "cara" sola, para no confundirla con
# "carácter" o "caramelo". Puede seguir fallando con "cara" de rostro: que la IA
# verifique el sentido queda como mejora futura.
PALABRAS_COMPLETAS_PREOCUPACION: dict[str, tuple[str, ...]] = {"costo": ("cara",)}


def preocupaciones_desde_texto(preocupacion: str) -> set[str]:
    texto = normalizar(preocupacion)
    codigos = {
        codigo
        for codigo, palabras in PALABRAS_PREOCUPACION.items()
        if any(palabra in texto for palabra in palabras)
    }
    for codigo, palabras in PALABRAS_COMPLETAS_PREOCUPACION.items():
        if any(re.search(rf"(?<![a-z]){p}(?![a-z])", texto) for p in palabras):
            codigos.add(codigo)
    return codigos


def perfil_desde_datos(
    etiquetas: Iterable[str],
    notas: Mapping[str, Nota],
    presupuesto_soles: int | None,
    preferencia: str,
    preocupacion: str,
    edad: int | None = None,
    grado: str | None = None,
) -> Perfil:
    """Notas y presupuesto exactos; ambición y preocupaciones por palabras.

    Sirve para `current_profile` del contrato, que no trae `id` ni `ciudad`.
    """
    return Perfil(
        etiquetas=set(etiquetas),
        notas=dict(notas),
        presupuesto_soles=presupuesto_soles,
        ambicion=ambicion_desde_preferencia(preferencia),
        preocupaciones=preocupaciones_desde_texto(preocupacion),
        edad=edad,
        grado=grado,
    )


def perfil_desde_demo(demo: PerfilDemo, etiquetas: Iterable[str]) -> Perfil:
    return perfil_desde_datos(
        etiquetas,
        demo.notas,
        demo.presupuesto_mensual_soles,
        demo.preferencia,
        demo.preocupacion,
        demo.edad,
        demo.grado,
    )
