"""Capacidad C (docs/logica-orientacion.md, §3.4)."""

from __future__ import annotations

from collections.abc import Mapping

from domain.modelos import Carrera, Nota

VALOR_NOTA: dict[Nota, int] = {"AD": 4, "A": 3, "B": 2, "C": 1}
CAPACIDAD_NEUTRAL = 0.5


def capacidad(carrera: Carrera, notas: Mapping[str, Nota]) -> float:
    """(promedio de las notas conocidas en sus cursos − 1) ÷ 3; sin notas, 0,5."""
    conocidas = [VALOR_NOTA[notas[curso]] for curso in carrera.cursos if curso in notas]
    if not conocidas:
        return CAPACIDAD_NEUTRAL
    return (sum(conocidas) / len(conocidas) - 1) / 3


def mejor_curso(carrera: Carrera, notas: Mapping[str, Nota]) -> tuple[str, Nota] | None:
    """Curso relacionado con la mejor nota conocida. Empate: el primero de la carrera."""
    mejor: tuple[str, Nota] | None = None
    for curso in carrera.cursos:
        nota = notas.get(curso)
        if nota is not None and (
            mejor is None or VALOR_NOTA[nota] > VALOR_NOTA[mejor[1]]
        ):
            mejor = (curso, nota)
    return mejor
