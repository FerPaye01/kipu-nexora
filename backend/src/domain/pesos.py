"""Puntos de los criterios y pesos normalizados (docs/logica-orientacion.md, §3.6)."""

from __future__ import annotations

from collections.abc import Mapping
from typing import Literal

from domain.modelos import Criterio

CRITERIOS: tuple[Criterio, ...] = ("gusto", "capacidad", "viabilidad")
Eleccion = Literal["a", "b", "igual"]


def puntos_iniciales(gusto_incierto: bool) -> dict[Criterio, int]:
    """Gusto 2, capacidad 1, viabilidad 1. Con "No sé qué me gusta", el gusto parte en 1."""
    return {"gusto": 1 if gusto_incierto else 2, "capacidad": 1, "viabilidad": 1}


def aplicar_dilema(
    puntos: Mapping[Criterio, int],
    criterio_a: Criterio,
    criterio_b: Criterio,
    eleccion: Eleccion,
) -> dict[Criterio, int]:
    """La opción elegida suma 2 a su criterio; "Me da igual" suma 1 a cada uno."""
    for criterio in (criterio_a, criterio_b):
        if criterio not in CRITERIOS:
            raise ValueError(f"Criterio desconocido: {criterio!r}")
    if criterio_a == criterio_b:
        raise ValueError("Un dilema compara dos criterios distintos")
    nuevos = dict(puntos)
    if eleccion == "a":
        nuevos[criterio_a] += 2
    elif eleccion == "b":
        nuevos[criterio_b] += 2
    elif eleccion == "igual":
        nuevos[criterio_a] += 1
        nuevos[criterio_b] += 1
    else:
        raise ValueError(f"Elección de dilema desconocida: {eleccion!r}")
    return nuevos


def normalizar(puntos: Mapping[Criterio, int]) -> dict[Criterio, float]:
    """Peso = puntos del criterio ÷ suma de puntos (suman 1)."""
    total = sum(puntos[criterio] for criterio in CRITERIOS)
    if total <= 0:
        raise ValueError("Los puntos deben sumar más que 0")
    return {criterio: puntos[criterio] / total for criterio in CRITERIOS}
