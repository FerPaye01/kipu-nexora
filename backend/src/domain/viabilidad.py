"""Ajuste de tiempo T y viabilidad V (docs/logica-orientacion.md, §3.7)."""

from __future__ import annotations

from domain.economia import estado_economico, valor_economico
from domain.modelos import Ambicion, Carrera

# El catálogo solo tiene carreras de 3, 5, 6 y 7 años; la tabla cubre esas.
DURACIONES = frozenset({3, 5, 6, 7})

AJUSTE_TIEMPO: dict[str, dict[int, float]] = {
    "trabajar_pronto": {3: 1.0, 5: 0.3, 6: 0.1, 7: 0.1},
    "formarme_mas": {3: 0.5, 5: 1.0, 6: 1.0, 7: 1.0},
}
AJUSTE_SIN_PREFERENCIA = 1.0  # "No sé" o sin dato


def ajuste_tiempo(duracion: int, ambicion: Ambicion | None) -> float:
    if duracion not in DURACIONES:
        raise ValueError(
            f"Duración sin ajuste definido: {duracion} años (la tabla cubre 3, 5, 6 y 7)"
        )
    tabla = AJUSTE_TIEMPO.get(ambicion or "")
    return tabla[duracion] if tabla else AJUSTE_SIN_PREFERENCIA


def viabilidad(carrera: Carrera, presupuesto: int, ambicion: Ambicion | None) -> float:
    """V = 0,7 × E + 0,3 × T."""
    e = valor_economico(estado_economico(carrera, presupuesto))
    t = ajuste_tiempo(carrera.duracion_anios, ambicion)
    return 0.7 * e + 0.3 * t
