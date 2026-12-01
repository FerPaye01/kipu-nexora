"""Registro anónimo de eventos en JSONL (docs/plan-backend.md, §6.5).

Una línea JSON por evento. Nunca lleva texto libre, IP ni datos del navegador:
solo los campos de `EventoAnonimo`.
"""

from __future__ import annotations

import asyncio
import json
from dataclasses import asdict
from pathlib import Path

from domain.modelos import EventoAnonimo


class EventosJSONL:
    def __init__(self, ruta: Path) -> None:
        self._ruta = ruta
        self._candado = asyncio.Lock()

    async def registrar(self, evento: EventoAnonimo) -> None:
        datos = asdict(evento)
        datos["session_id"] = str(evento.session_id)
        datos["momento"] = evento.momento.isoformat()
        datos["codigos"] = list(evento.codigos)
        linea = json.dumps(datos, ensure_ascii=False)
        async with self._candado:
            self._ruta.parent.mkdir(parents=True, exist_ok=True)
            with self._ruta.open("a", encoding="utf-8") as archivo:
                archivo.write(linea + "\n")
