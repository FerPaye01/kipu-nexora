"""Rutas `/api/v1` (docs/plan-backend.md, §8; contrato v0.2)."""

from __future__ import annotations

from dataclasses import dataclass

from fastapi import APIRouter, Request

from adapters.inbound.http import esquemas, mapeo
from adapters.inbound.http.limites import LimitadorVentana
from application.errores import DemasiadasSolicitudes
from application.servicio_orientacion import ServicioOrientacion
from domain.flujo import Contexto
from domain.modelos import Respuesta

VERSION_CONTRATO = "0.2"
ERRORES = {
    404: {"model": esquemas.ErrorRespuesta},
    409: {"model": esquemas.ErrorDesfasada},
    422: {"model": esquemas.ErrorRespuesta},
    429: {"model": esquemas.ErrorRespuesta},
}


@dataclass
class Dependencias:
    servicio: ServicioOrientacion
    ctx: Contexto
    proveedor_ia: str
    limite_turnos: LimitadorVentana
    limite_sesiones_nuevas: LimitadorVentana
    limite_retomar: LimitadorVentana


def _deps(request: Request) -> Dependencias:
    return request.app.state.deps


def _ip(request: Request) -> str:
    return request.client.host if request.client else "desconocida"


router = APIRouter(prefix="/api/v1")


@router.get(
    "/health", response_model=esquemas.Salud, tags=["sistema"], summary="Estado"
)
async def health(request: Request) -> esquemas.Salud:
    deps = _deps(request)
    return esquemas.Salud(
        estado="ok",
        contrato=VERSION_CONTRATO,
        carreras=len(deps.ctx.carreras),
        banco=deps.ctx.banco.version,
        proveedor_ia=deps.proveedor_ia,
    )


@router.get(
    "/profiles",
    response_model=list[esquemas.PerfilDemo],
    tags=["demo"],
    summary="Perfiles ficticios P01–P10",
)
async def profiles(request: Request) -> list[esquemas.PerfilDemo]:
    return [mapeo.perfil_demo(p) for p in _deps(request).servicio.perfiles()]


@router.post(
    "/orientation/turn",
    response_model=esquemas.TurnoRespuesta,
    tags=["orientación"],
    summary="Un turno del flujo",
    responses=ERRORES,
)
async def turn(
    solicitud: esquemas.TurnoSolicitud, request: Request
) -> esquemas.TurnoRespuesta:
    deps = _deps(request)
    if solicitud.session_id is None:
        if not deps.limite_sesiones_nuevas.permitir(_ip(request)):
            raise DemasiadasSolicitudes()
    elif not deps.limite_turnos.permitir(str(solicitud.session_id)):
        raise DemasiadasSolicitudes()

    r = solicitud.respuesta
    resultado = await deps.servicio.turno(
        session_id=solicitud.session_id,
        modo=solicitud.modo,
        respuesta=(
            Respuesta(r.pregunta_id, tuple(r.codigos), r.valor, r.career_id)
            if r
            else None
        ),
        message=solicitud.message,
        perfil_demo=(
            mapeo.datos_perfil(solicitud.current_profile)
            if solicitud.current_profile
            else None
        ),
    )
    return mapeo.turno(resultado, deps.ctx)


@router.post(
    "/orientation/resume",
    response_model=esquemas.TurnoRespuesta,
    tags=["orientación"],
    summary="Retomar con código de retorno",
    responses=ERRORES,
)
async def resume(
    solicitud: esquemas.RetomarSolicitud, request: Request
) -> esquemas.TurnoRespuesta:
    deps = _deps(request)
    if not deps.limite_retomar.permitir(_ip(request)):
        raise DemasiadasSolicitudes()
    resultado = await deps.servicio.retomar(solicitud.codigo_retorno)
    return mapeo.turno(resultado, deps.ctx)
