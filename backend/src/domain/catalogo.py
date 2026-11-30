"""Textos normalizados, vocabulario de gustos, cursos y áreas (docs/plan-backend.md, §4.3)."""

from __future__ import annotations

import re
import unicodedata
from collections.abc import Iterable

from domain.modelos import Carrera


def normalizar(texto: str) -> str:
    """Minúsculas y sin tildes (NFKD). Es la forma en que se comparan los textos."""
    sin_tildes = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode()
    return sin_tildes.lower()


def slug(texto: str) -> str:
    """`trabajo manual de precisión` → `trabajo_manual_de_precision`."""
    return re.sub(r"[^a-z0-9]+", "_", normalizar(texto).strip()).strip("_")


def vocabulario(textos: Iterable[str]) -> dict[str, str]:
    """slug → texto original (el primero que aparece), para mostrarlo."""
    resultado: dict[str, str] = {}
    for texto in textos:
        resultado.setdefault(slug(texto), texto)
    return resultado


def cursos(carreras: Iterable[Carrera]) -> dict[str, str]:
    """slug → nombre del curso. Ej.: `matematica` → `Matemática`."""
    resultado: dict[str, str] = {}
    for carrera in carreras:
        for nombre in carrera.cursos:
            resultado.setdefault(slug(nombre), nombre)
    return resultado


def areas(carreras: Iterable[Carrera]) -> set[str]:
    return {carrera.area for carrera in carreras}
