"""
Escribe docs/openapi.json sin levantar el servidor (docs/plan-backend.md, §11).

Uso, desde la carpeta backend/ (con el entorno .venv activo):
    python scripts/exportar_openapi.py            # escribe ../docs/openapi.json
    python scripts/exportar_openapi.py otra/ruta.json

El frontend genera sus tipos con:
    npx openapi-typescript ../docs/openapi.json -o src/shared/api/tipos.ts

Siempre usa LLM_PROVIDER=reglas: el contrato no depende del proveedor de IA ni
de la .env local, y no hace falta ninguna clave.
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
DESTINO = BACKEND.parent / "docs" / "openapi.json"
sys.path.insert(0, str(BACKEND / "src"))

# main.py crea `app` al importarse: estas variables ganan sobre backend/.env.
os.environ["LLM_PROVIDER"] = "reglas"
os.environ["SESIONES_BACKEND"] = "memoria"

from config import Settings
from main import create_app


def contrato() -> str:
    """El OpenAPI como texto estable (mismo orden y formato en cada corrida)."""
    app = create_app(Settings(_env_file=None, llm_provider="reglas"))
    return json.dumps(app.openapi(), ensure_ascii=False, indent=2) + "\n"


def main() -> int:
    destino = Path(sys.argv[1]) if len(sys.argv) > 1 else DESTINO
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(contrato(), encoding="utf-8")
    print(f"OpenAPI escrito en {destino}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
