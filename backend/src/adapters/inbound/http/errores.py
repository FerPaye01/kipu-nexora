"""Formato único de error: {"error": {"codigo", "mensaje", "detalle"}} (contrato v0.2).

Nunca devuelve trazas ni el cuerpo de la solicitud (podría traer texto libre).
"""

from __future__ import annotations

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from adapters.inbound.http import mapeo
from application.errores import ErrorDeAplicacion
from domain.flujo import PreguntaDesfasada, RespuestaInvalida

log = logging.getLogger("nexora")

MENSAJE_INTERNO = "Algo falló de nuestro lado. Intenta de nuevo."
CODIGO_POR_HTTP = {
    404: "ruta_no_encontrada",
    405: "metodo_no_permitido",
    413: "cuerpo_muy_grande",
}


def error(
    http: int, codigo: str, mensaje: str, detalle: dict | None = None
) -> JSONResponse:
    return JSONResponse(
        status_code=http,
        content={
            "error": {"codigo": codigo, "mensaje": mensaje, "detalle": detalle or {}}
        },
    )


def instalar(app: FastAPI) -> None:
    @app.exception_handler(ErrorDeAplicacion)
    async def _aplicacion(_: Request, exc: ErrorDeAplicacion) -> JSONResponse:
        return error(exc.http, exc.codigo, exc.mensaje, exc.detalle)

    @app.exception_handler(PreguntaDesfasada)
    async def _desfasada(request: Request, exc: PreguntaDesfasada) -> JSONResponse:
        detalle: dict[str, object] = {"pregunta_pendiente": exc.pendiente}
        if exc.session_id is not None:
            # El turno vigente completo, para que el frontend se resincronice.
            deps = request.app.state.deps
            vigente = await deps.servicio.vigente(exc.session_id)
            if vigente is not None:
                detalle["turno"] = mapeo.turno(vigente, deps.ctx).model_dump(
                    mode="json"
                )
        return error(
            409,
            "pregunta_desfasada",
            "Esa pregunta ya no es la pendiente. Sigamos con la actual.",
            detalle,
        )

    @app.exception_handler(RespuestaInvalida)
    async def _invalida(_: Request, exc: RespuestaInvalida) -> JSONResponse:
        return error(422, "validacion", exc.mensaje, exc.detalle)

    @app.exception_handler(RequestValidationError)
    async def _validacion(_: Request, exc: RequestValidationError) -> JSONResponse:
        # Solo ubicación y motivo: el valor enviado no se devuelve.
        campos = [
            {
                "campo": ".".join(str(p) for p in e["loc"] if p != "body"),
                "motivo": e["msg"],
            }
            for e in exc.errors()
        ]
        return error(
            422, "validacion", "Revisa los datos enviados.", {"campos": campos}
        )

    @app.exception_handler(HTTPException)
    async def _http(_: Request, exc: HTTPException) -> JSONResponse:
        codigo = CODIGO_POR_HTTP.get(exc.status_code, "error_http")
        return error(exc.status_code, codigo, str(exc.detail))

    @app.exception_handler(Exception)
    async def _interno(_: Request, exc: Exception) -> JSONResponse:
        log.error("Error interno: %s", type(exc).__name__)
        return error(500, "interno", MENSAJE_INTERNO)
