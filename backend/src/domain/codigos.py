"""Código de retorno (docs/plan-backend.md, §5.2; contrato: `POST /orientation/resume`)."""

from __future__ import annotations

import secrets

# A–Z y 2–9 sin I, O, 0 ni 1, para que no se confundan al copiarlos.
ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
LARGO = 6


def nuevo_codigo() -> str:
    return "".join(secrets.choice(ALFABETO) for _ in range(LARGO))


def es_codigo_valido(codigo: str) -> bool:
    return len(codigo) == LARGO and all(c in ALFABETO for c in codigo)
