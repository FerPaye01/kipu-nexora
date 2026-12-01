"""Punto de entrada de la API de NEXORA AI.

Se arranca desde backend/ con:
    uvicorn main:app --app-dir src --reload --no-access-log --port 8000

create_app() arma los adaptadores según la configuración. Si el catálogo, los
sinónimos o el banco tienen errores, la app no arranca y el mensaje dice qué falla.
"""

from __future__ import annotations

from collections.abc import Mapping, Sequence

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from adapters.inbound.http import errores
from adapters.inbound.http.limites import LimitadorVentana, LimiteCuerpo
from adapters.inbound.http.rutas import VERSION_CONTRATO, Dependencias, router
from adapters.outbound.banco_yaml import cargar_banco
from adapters.outbound.catalogo_csv import CatalogoCSV, cargar_riesgo, cargar_sinonimos
from adapters.outbound.eventos_jsonl import EventosJSONL
from adapters.outbound.eventos_supabase import EventosSupabase
from adapters.outbound.ia_reglas import IAReglas
from adapters.outbound.sesiones_memoria import SesionesMemoria
from adapters.outbound.sesiones_supabase import SesionesSupabase
from application.servicio_orientacion import ServicioOrientacion
from config import Settings
from domain.flujo import Contexto
from domain.puertos import AgenteIAPort, RegistroEventosPort, SesionesPort
from domain.riesgo import ListasRiesgo


def crear_ia(
    settings: Settings,
    ctx: Contexto,
    sinonimos: Mapping[str, Sequence[str]],
    listas_riesgo: ListasRiesgo,
) -> AgenteIAPort:
    """Adaptador según LLM_PROVIDER. Las reglas son siempre el respaldo."""
    reglas = IAReglas(sinonimos, ctx.vocabulario, ctx.carreras, listas_riesgo)
    if settings.llm_provider == "reglas":
        return reglas
    comunes = {
        "respaldo": reglas,
        "vocabulario": ctx.vocabulario,
        "carreras": ctx.carreras,
        "listas_riesgo": listas_riesgo,
        "timeout_segundos": settings.ia_timeout_segundos,
        "reformular": settings.ia_reformular,
    }
    if settings.llm_provider == "gemini":
        from adapters.outbound.ia_gemini import IAGemini

        assert settings.gemini_api_key and settings.gemini_model
        return IAGemini(
            settings.gemini_api_key.get_secret_value(), settings.gemini_model, **comunes
        )
    from adapters.outbound.ia_openrouter import IAOpenRouter

    assert settings.openrouter_api_key and settings.openrouter_model
    return IAOpenRouter(
        settings.openrouter_api_key.get_secret_value(),
        settings.openrouter_model,
        **comunes,
    )


def crear_almacenes(
    settings: Settings, cliente_http: httpx.AsyncClient | None = None
) -> tuple[SesionesPort, RegistroEventosPort]:
    """Sesiones y eventos según SESIONES_BACKEND. Con Supabase van ambos allá."""
    if settings.sesiones_backend == "supabase":
        assert settings.supabase_url and settings.supabase_secret_key
        url, clave = (
            settings.supabase_url,
            settings.supabase_secret_key.get_secret_value(),
        )
        cliente = cliente_http or httpx.AsyncClient(timeout=10)
        return (
            SesionesSupabase(
                url,
                clave,
                settings.sesion_ttl_minutos,
                settings.codigo_retorno_dias,
                cliente=cliente,
            ),
            EventosSupabase(url, clave, cliente=cliente),
        )
    return (
        SesionesMemoria(settings.sesion_ttl_minutos, settings.codigo_retorno_dias),
        EventosJSONL(settings.eventos_path),
    )


def create_app(
    settings: Settings | None = None, cliente_http: httpx.AsyncClient | None = None
) -> FastAPI:
    """`cliente_http` permite probar Supabase sin red (se inyecta un transporte falso)."""
    settings = settings or Settings()
    sesiones, eventos = crear_almacenes(settings, cliente_http)

    catalogo = CatalogoCSV(
        settings.catalog_path, settings.profiles_path, settings.extended_catalog_path
    )
    vocabulario = catalogo.vocabulario()
    sinonimos = cargar_sinonimos(settings.sinonimos_path, vocabulario)
    banco = cargar_banco(settings.banco_path, catalogo)
    listas_riesgo = cargar_riesgo(settings.riesgo_path)
    ctx = Contexto(
        banco=banco,
        carreras=tuple(catalogo.carreras()),
        vocabulario=vocabulario,
        cursos=catalogo.cursos(),
    )
    servicio = ServicioOrientacion(
        ctx=ctx,
        perfiles_demo=catalogo.perfiles_demo(),
        sesiones=sesiones,
        eventos=eventos,
        ia=crear_ia(settings, ctx, sinonimos, listas_riesgo),
        listas_riesgo=listas_riesgo,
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
