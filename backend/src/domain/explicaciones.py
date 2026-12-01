"""Plantillas de textos, sin IA (docs/plan-backend.md, §5.5).

Todo dato que aparece aquí sale del catálogo o del perfil.
"""

from __future__ import annotations

import re
from collections.abc import Mapping, Sequence
from dataclasses import dataclass

from domain.capacidad import mejor_curso
from domain.catalogo import normalizar
from domain.economia import (
    estado_economico,
    presupuesto_por_confirmar,
    presupuesto_usado,
)
from domain.gustos import etiquetas_en_comun
from domain.modelos import Carrera, EstadoEconomico, Perfil
from domain.viabilidad import ajuste_tiempo

MAX_POR_QUE = 300
MAX_FRASES_POR_QUE = 3
MAX_ETIQUETAS_POR_QUE = 3
# Si no aplica ninguna de las 3 frases (decidido el 29-11).
POR_QUE_SIN_MOTIVO = "Es una opción para explorar: todavía sé poco de lo que te gusta."
PREFIJO_PRESUPUESTO_POR_CONFIRMAR = "Con el presupuesto por confirmar: "
MENSAJE_RECOMENDACION = (
    "Con lo que me contaste, estas 3 opciones del catálogo oficial encajan contigo:"
)
CONSEJO_POR_ESTADO: dict[EstadoEconomico, str] = {
    "publica_o_beca": "La opción pública depende del examen de admisión.",
    "sin_ruta_publica": "Revisen becas antes de descartarla.",
}


@dataclass(frozen=True, slots=True)
class ResumenFamilia:
    inversion_estimada: str
    requisitos: str
    salidas_laborales: tuple[str, ...]
    alerta_o_consejo: str


def soles(monto: int) -> str:
    """Monto con separador de miles: `S/ 2,500`."""
    return f"S/ {monto:,}"


def unir(elementos: Sequence[str]) -> str:
    """`a`, `a y b`, `a, b y c` (o `e` antes de un sonido i: `datos e investigar`)."""
    if len(elementos) <= 1:
        return "".join(elementos)
    ultimo = elementos[-1]
    conjuncion = "e" if re.match(r"h?i(?![aeiou])", normalizar(ultimo)) else "y"
    return f"{', '.join(elementos[:-1])} {conjuncion} {ultimo}"


def _duracion_calza(carrera: Carrera, perfil: Perfil) -> bool:
    return perfil.ambicion in ("trabajar_pronto", "formarme_mas") and (
        ajuste_tiempo(carrera.duracion_anios, perfil.ambicion) == 1.0
    )


def por_que_encaja_estudiante(
    carrera: Carrera, perfil: Perfil, vocabulario: Mapping[str, str]
) -> str:
    """Hasta 3 frases, ≤ 300 caracteres. Nunca vacío: el contrato exige un porqué.

    Orden: gustos, área elegida (aprobado el 01-12), nota y duración.
    """
    frases: list[str] = []
    comunes = etiquetas_en_comun(carrera, perfil.etiquetas)
    if comunes:
        textos = [vocabulario.get(e, e) for e in comunes[:MAX_ETIQUETAS_POR_QUE]]
        frases.append(f"Coincide con lo que te gusta: {unir(textos)}.")
    if carrera.area in perfil.areas:
        frases.append(f"Es del área que elegiste: {carrera.area}.")
    mejor = mejor_curso(carrera, perfil.notas)
    if mejor is not None:
        curso, nota = mejor
        if nota in ("AD", "A"):
            frases.append(f"Tus notas en {curso} ({nota}) te ayudan.")
        elif nota == "C":
            frases.append(f"Te pedirá esfuerzo en {curso}.")
    if _duracion_calza(carrera, perfil):
        frases.append(f"Dura {carrera.duracion_anios} años, como prefieres.")

    texto = ""
    for frase in frases[:MAX_FRASES_POR_QUE]:
        candidato = f"{texto} {frase}".strip()
        if len(candidato) > MAX_POR_QUE:
            break
        texto = candidato
    return texto or POR_QUE_SIN_MOTIVO


def viabilidad_economica(carrera: Carrera, perfil: Perfil) -> str:
    estado = estado_economico(carrera, presupuesto_usado(perfil))
    minimo, maximo = soles(carrera.pension_min), soles(carrera.pension_max)
    if estado == "privada_alcanzable" and carrera.pension_min == 0:
        texto = (
            f"Cabe en tu presupuesto estimado, incluso en privada (hasta {maximo} al mes). "
            "También hay opción pública o con beca."
        )
    elif estado == "privada_alcanzable":
        texto = (
            f"Hay opciones privadas desde {minimo} al mes, dentro de tu presupuesto "
            "estimado. No tiene opción pública."
        )
    elif estado == "publica_o_beca":
        texto = (
            "Hay opción pública o con beca (S/ 0, con examen de admisión); la privada "
            f"llega a {maximo} al mes, por encima de tu presupuesto estimado."
        )
    else:
        texto = (
            f"Hoy no entra en tu presupuesto estimado: la privada cuesta desde {minimo} "
            "al mes y no tiene opción pública. Revisen becas o confírmenlo en familia."
        )
    if presupuesto_por_confirmar(perfil):
        texto = PREFIJO_PRESUPUESTO_POR_CONFIRMAR + texto[0].lower() + texto[1:]
    return texto


def afinidades_detectadas(
    carrera: Carrera, perfil: Perfil, vocabulario: Mapping[str, str]
) -> list[str]:
    """Etiquetas en común y "{curso} ({nota})" del mejor curso relacionado."""
    afinidades = [
        vocabulario.get(e, e) for e in etiquetas_en_comun(carrera, perfil.etiquetas)
    ]
    mejor = mejor_curso(carrera, perfil.notas)
    if mejor is not None:
        afinidades.append(f"{mejor[0]} ({mejor[1]})")
    return afinidades


def inversion_estimada(carrera: Carrera) -> str:
    maximo = soles(carrera.pension_max)
    if carrera.pension_min == 0:
        return f"S/ 0 (público/beca) hasta {maximo}/mes referencial"
    return f"Desde {soles(carrera.pension_min)} hasta {maximo}/mes referencial"


def resumen_familia(
    carrera: Carrera, perfil: Perfil, avisos: Sequence[str] = ()
) -> ResumenFamilia:
    """`avisos`: textos del banco que apliquen (sede, primer paso), en ese orden."""
    estado = estado_economico(carrera, presupuesto_usado(perfil))
    partes = [CONSEJO_POR_ESTADO[estado]] if estado in CONSEJO_POR_ESTADO else []
    partes += list(avisos)
    return ResumenFamilia(
        inversion_estimada=inversion_estimada(carrera),
        requisitos="; ".join(carrera.requisitos),
        salidas_laborales=carrera.salidas_laborales,
        alerta_o_consejo=" ".join(partes),
    )


def mensaje_recomendacion(aviso_primer_paso: str | None = None) -> str:
    """`agent_message` de S5. El aviso de primer paso, si aplica, va antes."""
    if aviso_primer_paso:
        return f"{aviso_primer_paso} {MENSAJE_RECOMENDACION}"
    return MENSAJE_RECOMENDACION


# ---------- Marcadores de preguntas (plan §5.3) ----------

# Del requisito más exigente al menos exigente (requisito normalizado → frase).
EXIGENCIAS: tuple[tuple[str, str], ...] = (
    ("examen de admision muy competitivo", "su examen de admisión es muy competitivo"),
    ("examen de admision y de aptitud", "pide examen de admisión y de aptitud"),
    ("examen medico para practicas", "pide examen médico para las prácticas"),
    ("costo de instrumental", "tiene costo de instrumental"),
    ("costo de insumos y uniforme", "tiene costos de insumos y uniforme"),
    (
        "algunas instituciones piden prueba de aptitud",
        "algunas instituciones piden prueba de aptitud",
    ),
    ("examen de admision", "pide examen de admisión"),
    ("evaluacion de ingreso", "pide una evaluación de ingreso"),
    ("secundaria completa", "pide secundaria completa"),
)


def exigencia(carrera: Carrera) -> str:
    requisitos = {normalizar(r).strip() for r in carrera.requisitos}
    for clave, frase in EXIGENCIAS:
        if clave in requisitos:
            return frase
    return EXIGENCIAS[-1][1]


def costo_contraparte(carrera: Carrera) -> str:
    if carrera.pension_min == 0:
        return (
            "hay opción pública o con beca y la privada llega a "
            f"{soles(carrera.pension_max)} al mes"
        )
    return (
        "no tiene opción pública y la privada cuesta desde "
        f"{soles(carrera.pension_min)} al mes"
    )


def marcadores_contraparte(carrera: Carrera) -> dict[str, str]:
    """Para S3_contraparte."""
    return {
        "carrera_nombre": carrera.nombre,
        "duracion_anios": str(carrera.duracion_anios),
        "exigencia": exigencia(carrera),
        "costo": costo_contraparte(carrera),
    }


def marcadores_coherencia(carrera: Carrera, perfil: Perfil) -> dict[str, str]:
    """Para S3_coherencia_notas: el primer curso de la carrera con C."""
    curso = next((c for c in carrera.cursos if perfil.notas.get(c) == "C"), "")
    return {"carrera_nombre": carrera.nombre, "curso": curso, "nota": "C"}
