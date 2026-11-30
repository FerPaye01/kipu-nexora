"""Presupuesto, estado económico y valor E (docs/logica-orientacion.md, §3.3)."""

from __future__ import annotations

from domain.modelos import Carrera, EstadoEconomico, Perfil

# Límite bajo de cada rango de S3_presupuesto. "No sé" cuenta como 0.
PRESUPUESTO_POR_CODIGO: dict[str, int] = {
    "hasta_700": 0,
    "700_1200": 700,
    "1200_1800": 1200,
    "mas_1800": 1800,
    "no_se": 0,
}

VALOR_ECONOMICO: dict[EstadoEconomico, float] = {
    "privada_alcanzable": 1.0,
    "publica_o_beca": 0.6,
    "sin_ruta_publica": 0.0,
}


def presupuesto_desde_codigo(codigo: str) -> int:
    try:
        return PRESUPUESTO_POR_CODIGO[codigo]
    except KeyError:
        raise ValueError(f"Código de presupuesto desconocido: {codigo!r}") from None


def presupuesto_usado(perfil: Perfil) -> int:
    """P para el cálculo. Sin dato se trata como "No sé": 0."""
    return perfil.presupuesto_soles if perfil.presupuesto_soles is not None else 0


def presupuesto_por_confirmar(perfil: Perfil) -> bool:
    return perfil.presupuesto_codigo == "no_se" or perfil.presupuesto_soles is None


def estado_economico(carrera: Carrera, presupuesto: int) -> EstadoEconomico:
    """Regla del 29-11.

    - Privada alcanzable: mínimo = 0 y máximo ≤ P, o mínimo > 0 y mínimo ≤ P.
    - Pública o beca: mínimo = 0 y máximo > P.
    - Sin ruta pública: mínimo > P.
    """
    if carrera.pension_min == 0:
        if carrera.pension_max <= presupuesto:
            return "privada_alcanzable"
        return "publica_o_beca"
    if carrera.pension_min <= presupuesto:
        return "privada_alcanzable"
    return "sin_ruta_publica"


def valor_economico(estado: EstadoEconomico) -> float:
    return VALOR_ECONOMICO[estado]
