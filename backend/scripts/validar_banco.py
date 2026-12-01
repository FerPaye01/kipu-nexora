"""
Valida backend/data/banco-preguntas.yaml contra el catálogo oficial.

Uso, desde la carpeta backend/ (con el entorno .venv activo):
    python scripts/validar_banco.py

Sale con código 1 si encuentra errores. Usa la misma validación con la que
arranca el backend (src/adapters/outbound/banco_yaml.py, plan-backend §6.3).
"""

from __future__ import annotations

import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND / "src"))

from adapters.outbound.banco_yaml import BancoInvalido, cargar_banco
from adapters.outbound.catalogo_csv import CatalogoCSV


def main() -> int:
    datos = BACKEND / "data"
    catalogo = CatalogoCSV(
        datos / "manantial-carreras.csv", datos / "manantial-perfiles.csv"
    )
    try:
        banco = cargar_banco(datos / "banco-preguntas.yaml", catalogo)
    except BancoInvalido as error:
        print(error)
        return 1
    print(f"Banco válido: versión {banco.version}, {len(banco.preguntas)} preguntas.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
