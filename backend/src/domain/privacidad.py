"""Máscara de datos personales antes de la IA (docs/plan-backend.md, §9).

El texto enmascarado tampoco se guarda: solo se usa para extraer etiquetas.
"""

from __future__ import annotations

import re

CORREO = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
# Celular peruano: 9 dígitos que empiezan con 9, con o sin espacios o guiones.
CELULAR = re.compile(r"(?<!\d)9(?:[ -]?\d){8}(?!\d)")
DNI = re.compile(r"(?<!\d)\d{8}(?!\d)")


def enmascarar(texto: str) -> str:
    texto = CORREO.sub("[correo]", texto)
    texto = CELULAR.sub("[telefono]", texto)
    return DNI.sub("[dni]", texto)
