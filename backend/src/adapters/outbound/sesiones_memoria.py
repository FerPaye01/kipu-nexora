"""Sesiones en memoria (docs/plan-backend.md, §6.4).

Todo se pierde al reiniciar: basta para la demo (la persistencia es la Fase 6).
"""

from __future__ import annotations

import copy
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from uuid import UUID

from domain.modelos import Sesion
from domain.puertos import ConflictoDeVersion


def ahora_utc() -> datetime:
    return datetime.now(UTC)


class SesionesMemoria:
    """`dict[UUID, Sesion]` más un índice por código de retorno."""

    def __init__(
        self,
        ttl_minutos: int,
        codigo_dias: int,
        reloj: Callable[[], datetime] = ahora_utc,
    ) -> None:
        self._sesiones: dict[UUID, Sesion] = {}
        self._por_codigo: dict[str, UUID] = {}
        self._ttl = timedelta(minutes=ttl_minutos)
        self._dias = timedelta(days=codigo_dias)
        self._reloj = reloj

    def _purgar(self) -> None:
        ahora = self._reloj()
        vencidas = [
            sid
            for sid, s in self._sesiones.items()
            if s.vence_en is not None and s.vence_en <= ahora
        ]
        for sid in vencidas:
            sesion = self._sesiones.pop(sid)
            if sesion.codigo_retorno:
                self._por_codigo.pop(sesion.codigo_retorno, None)

    async def obtener(self, id: UUID) -> Sesion | None:
        self._purgar()
        sesion = self._sesiones.get(id)
        return copy.deepcopy(sesion) if sesion else None

    async def obtener_por_codigo(self, codigo: str) -> Sesion | None:
        self._purgar()
        sid = self._por_codigo.get(codigo)
        return await self.obtener(sid) if sid else None

    async def guardar(self, sesion: Sesion, version_esperada: int) -> None:
        guardada = self._sesiones.get(sesion.id)
        version_actual = guardada.version if guardada else 0
        if version_actual != version_esperada:
            raise ConflictoDeVersion(str(sesion.id))
        ahora = self._reloj()
        sesion.version = version_esperada + 1
        sesion.actualizada_en = ahora
        sesion.creada_en = sesion.creada_en or ahora
        sesion.vence_en = ahora + (self._dias if sesion.codigo_retorno else self._ttl)
        self._sesiones[sesion.id] = copy.deepcopy(sesion)
        if sesion.codigo_retorno:
            self._por_codigo[sesion.codigo_retorno] = sesion.id
