"""Perfil de demo → Perfil del dominio (docs/plan-backend.md, §7.1).

Las etiquetas las calcula quien llama (extractor por reglas o IA). Aquí van las
reglas por palabras de la preferencia y la preocupación, que se buscan como
subcadena en texto normalizado (minúsculas, sin tildes).
"""

from __future__ import annotations

from collections.abc import Iterable

from domain.catalogo import normalizar
from domain.modelos import Ambicion, Perfil, PerfilDemo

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


def preocupaciones_desde_texto(preocupacion: str) -> set[str]:
    texto = normalizar(preocupacion)
    return {
        codigo
        for codigo, palabras in PALABRAS_PREOCUPACION.items()
        if any(palabra in texto for palabra in palabras)
    }


def perfil_desde_demo(demo: PerfilDemo, etiquetas: Iterable[str]) -> Perfil:
    """Notas y presupuesto exactos del perfil; ambición y preocupaciones por palabras."""
    return Perfil(
        etiquetas=set(etiquetas),
        notas=dict(demo.notas),
        presupuesto_soles=demo.presupuesto_mensual_soles,
        ambicion=ambicion_desde_preferencia(demo.preferencia),
        preocupaciones=preocupaciones_desde_texto(demo.preocupacion),
        edad=demo.edad,
        grado=demo.grado,
    )
