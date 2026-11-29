#!/usr/bin/env bash
# Inicia la API de NEXORA AI en Mac o Linux (docs/plan-backend.md, sección 11).
# Crea .venv si no existe, instala dependencias, copia .env.example a .env
# si falta y levanta el servidor en http://localhost:8000.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -x ".venv/bin/python" ]; then
  echo "Creando el entorno virtual .venv..."
  if command -v python3.12 >/dev/null 2>&1; then
    python3.12 -m venv .venv
  else
    python3 -m venv .venv
  fi
fi

# shellcheck disable=SC1091
source .venv/bin/activate
echo "Instalando dependencias..."
python -m pip install --disable-pip-version-check -r requirements.txt

if [ ! -f ".env" ]; then
  cp .env.example .env
  echo "Se creó .env a partir de .env.example."
fi

echo
echo "API lista en http://localhost:8000/docs"
echo "Para detener el servidor: Ctrl+C"
echo
exec python -m uvicorn main:app --app-dir src --reload --no-access-log --port 8000
