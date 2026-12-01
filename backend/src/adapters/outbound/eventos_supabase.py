"""Registro anónimo de eventos en Supabase (tabla `eventos` de §6.7). Fase 6.

Se usa con SESIONES_BACKEND=supabase (decidido el 01-12): en un servicio
gratuito el disco suele borrarse al reiniciar y el JSONL se perdería.
Si Supabase falla, el turno no se cae: el evento se pierde y queda un aviso
en el log (sin datos del evento).
"""

from __future__ import annotations

import logging

import httpx

from adapters.outbound.sesiones_supabase import cabeceras
from domain.modelos import EventoAnonimo

log = logging.getLogger("nexora.supabase")


def evento_a_fila(evento: EventoAnonimo) -> dict:
    return {
        "session_id": str(evento.session_id),
        "momento": evento.momento.isoformat(),
        "version_banco": evento.version_banco,
        "estado": evento.estado,
        "pregunta_id": evento.pregunta_id,
        "tipo": evento.tipo,
        "codigos": list(evento.codigos),
        "latencia": evento.latencia,
        "ruta": evento.ruta,
        "num_etiquetas": evento.num_etiquetas,
    }


class EventosSupabase:
    def __init__(
        self, url: str, clave: str, cliente: httpx.AsyncClient | None = None
    ) -> None:
        self._tabla = f"{url.rstrip('/')}/rest/v1/eventos"
        self._cabeceras = {**cabeceras(clave), "Prefer": "return=minimal"}
        self._cliente = cliente or httpx.AsyncClient(timeout=10)

    async def registrar(self, evento: EventoAnonimo) -> None:
        try:
            respuesta = await self._cliente.post(
                self._tabla, json=evento_a_fila(evento), headers=self._cabeceras
            )
            respuesta.raise_for_status()
        except httpx.HTTPError as error:
            log.warning("No se pudo registrar un evento (%s)", type(error).__name__)
