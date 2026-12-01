"""Punto de entrada de la API de NEXORA AI.

Se arranca desde backend/ con:
    uvicorn main:app --app-dir src --reload --no-access-log --port 8000

create_app() arma los adaptadores según la configuración. Si el catálogo, los
sinónimos o el banco tienen errores, la app no arranca y el mensaje dice qué falla.
"""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from adapters.inbound.http import errores
from adapters.inbound.http.limites import LimitadorVentana, LimiteCuerpo
from adapters.inbound.http.rutas import VERSION_CONTRATO, Dependencias, router
from adapters.outbound.banco_yaml import cargar_banco
from adapters.outbound.catalogo_csv import CatalogoCSV, cargar_sinonimos
from adapters.outbound.eventos_jsonl import EventosJSONL
from adapters.outbound.sesiones_memoria import SesionesMemoria
from application.servicio_orientacion import ServicioOrientacion
from config import Settings
from domain.flujo import Contexto


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()

    catalogo = CatalogoCSV(
        settings.catalog_path, settings.profiles_path, settings.extended_catalog_path
    )
    vocabulario = catalogo.vocabulario()
    sinonimos = cargar_sinonimos(settings.sinonimos_path, vocabulario)
    banco = cargar_banco(settings.banco_path, catalogo)
    ctx = Contexto(
        banco=banco,
        carreras=tuple(catalogo.carreras()),
        vocabulario=vocabulario,
        cursos=catalogo.cursos(),
    )
    servicio = ServicioOrientacion(
        ctx=ctx,
        perfiles_demo=catalogo.perfiles_demo(),
        sesiones=SesionesMemoria(
            settings.sesion_ttl_minutos, settings.codigo_retorno_dias
        ),
        eventos=EventosJSONL(settings.eventos_path),
        sinonimos=sinonimos,
        codigo_dias=settings.codigo_retorno_dias,
    )

    app = FastAPI(
        title="NEXORA AI",
        version=VERSION_CONTRATO,
        description=(
            "Orientador vocacional para estudiantes de 4.º y 5.º de secundaria. "
            "Contrato v0.2: docs/api-contract.md."
        ),
    )
    app.state.settings = settings
    app.state.deps = Dependencias(
        servicio=servicio,
        ctx=ctx,
        proveedor_ia=settings.llm_provider,
        limite_turnos=LimitadorVentana(settings.limite_turnos_por_minuto),
        limite_sesiones_nuevas=LimitadorVentana(
            settings.limite_sesiones_nuevas_por_minuto
        ),
        limite_retomar=LimitadorVentana(settings.limite_retomar_por_minuto),
    )
    errores.instalar(app)
    app.add_middleware(LimiteCuerpo)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.origenes_frontend,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
    )
    app.include_router(router)
    return app


app = create_app()
