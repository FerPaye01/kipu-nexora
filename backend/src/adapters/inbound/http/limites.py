"""Límites por minuto y tamaño del cuerpo (docs/plan-backend.md, §8).

En memoria, ventana deslizante. La IP solo vive en memoria durante la ventana;
nunca se registra.
"""

from __future__ import annotations

import time
from collections import defaultdict, deque
from collections.abc import Callable

from starlette.types import ASGIApp, Receive, Scope, Send

from adapters.inbound.http.errores import error

MAX_CUERPO = 16 * 1024
VENTANA_SEGUNDOS = 60.0


class LimitadorVentana:
    def __init__(
        self, limite: int, reloj: Callable[[], float] = time.monotonic
    ) -> None:
        self._limite = limite
        self._reloj = reloj
        self._marcas: dict[str, deque[float]] = defaultdict(deque)

    def permitir(self, clave: str) -> bool:
        ahora = self._reloj()
        marcas = self._marcas[clave]
        while marcas and ahora - marcas[0] >= VENTANA_SEGUNDOS:
            marcas.popleft()
        if not marcas:
            self._marcas.pop(clave, None)
            marcas = self._marcas[clave]
        if len(marcas) >= self._limite:
            return False
        marcas.append(ahora)
        return True


class LimiteCuerpo:
    """Responde 413 si el cuerpo supera 16 KB (por cabecera o al leerlo)."""

    def __init__(self, app: ASGIApp, maximo: int = MAX_CUERPO) -> None:
        self.app = app
        self.maximo = maximo

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        cabeceras = dict(scope.get("headers") or [])
        largo = cabeceras.get(b"content-length")
        if largo is not None and largo.isdigit() and int(largo) > self.maximo:
            await self._rechazar(scope, receive, send)
            return

        partes: list[bytes] = []
        total = 0
        mas = True
        while mas:
            mensaje = await receive()
            if mensaje["type"] != "http.request":
                break
            cuerpo = mensaje.get("body", b"")
            total += len(cuerpo)
            if total > self.maximo:
                await self._rechazar(scope, receive, send)
                return
            partes.append(cuerpo)
            mas = mensaje.get("more_body", False)

        cuerpo_completo = b"".join(partes)
        entregado = False

        async def recibir() -> dict:
            nonlocal entregado
            if not entregado:
                entregado = True
                return {
                    "type": "http.request",
                    "body": cuerpo_completo,
                    "more_body": False,
                }
            return await receive()

        await self.app(scope, recibir, send)

    @staticmethod
    async def _rechazar(scope: Scope, receive: Receive, send: Send) -> None:
        respuesta = error(413, "cuerpo_muy_grande", "La solicitud es demasiado grande.")
        await respuesta(scope, receive, send)
