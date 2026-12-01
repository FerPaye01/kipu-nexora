"""Detector de riesgo por palabras (docs/plan-backend.md, §4.5; logica §7)."""

from __future__ import annotations

from dataclasses import dataclass

from domain.catalogo import normalizar
from domain.modelos import NivelRiesgo

ORDEN: dict[NivelRiesgo, int] = {"ninguno": 0, "ambiguo": 1, "explicito": 2}


@dataclass(frozen=True, slots=True)
class ListasRiesgo:
    explicito: tuple[str, ...] = ()
    ambiguo: tuple[str, ...] = ()


def detectar(texto: str, listas: ListasRiesgo) -> NivelRiesgo:
    """Busca cada frase como subcadena en el texto normalizado. Explícito gana."""
    plano = " ".join(normalizar(texto).split())
    if any(frase in plano for frase in listas.explicito):
        return "explicito"
    if any(frase in plano for frase in listas.ambiguo):
        return "ambiguo"
    return "ninguno"


def mayor(a: NivelRiesgo, b: NivelRiesgo) -> NivelRiesgo:
    return a if ORDEN[a] >= ORDEN[b] else b
