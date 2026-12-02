#!/usr/bin/env bash
# Levanta backend y frontend juntos para la prueba de integración.
#
# Uso, desde la raíz del repo:  scripts/iniciar-integracion.sh
# Ctrl+C detiene los dos.
#
# - Backend: backend/scripts/iniciar-backend.sh (lee backend/.env) en :8000.
# - Frontend: Vite en 127.0.0.1:5173 (copia frontend/.env.example a .env si falta).
# - CORS: se permiten localhost y 127.0.0.1, porque Vite escucha en 127.0.0.1.
set -euo pipefail
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"

# Al salir (Ctrl+C o error), detener todo lo que arrancó este script.
trap 'trap - INT TERM EXIT; kill 0 2>/dev/null' INT TERM EXIT

export FRONTEND_ORIGIN="http://localhost:5173,http://127.0.0.1:5173"
"$RAIZ/backend/scripts/iniciar-backend.sh" &

cd "$RAIZ/frontend"
[ -f .env ] || cp .env.example .env
if [ ! -d node_modules ]; then
  echo "Instalando dependencias del frontend..."
  if [ -f package-lock.json ]; then npm ci; else npm install; fi
fi
npm run dev &

echo
echo "Backend:  http://localhost:8000/docs"
echo "Frontend: http://127.0.0.1:5173"
echo "Para detener los dos: Ctrl+C"
echo
wait
