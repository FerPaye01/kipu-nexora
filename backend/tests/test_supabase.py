"""Sesiones y eventos en Supabase, sin red (Fase 6 de plan-backend.md).

Criterio de "listo": el código de retorno sobrevive a un reinicio.
"""

import asyncio
import json
from datetime import UTC, datetime, timedelta

import pytest
from apoyo_api import RETOMAR, avanzar, post, turno
from falso_supabase import CLAVE, URL, SupabaseFalso
from fastapi.testclient import TestClient
from pydantic import SecretStr

from adapters.outbound.sesiones_supabase import (
    SesionesSupabase,
    cabeceras,
    sesion_a_json,
    sesion_desde_json,
)
from domain import flujo
from domain.modelos import Extraccion, Respuesta
from domain.puertos import ConflictoDeVersion
from main import create_app

DILEMAS_ESTUDIANTE = {
    "S4_gusto_vs_facilidad": ["a"],
    "S4_gusto_vs_viabilidad": ["a"],
    "S4_facilidad_vs_viabilidad": ["igual"],
}
DILEMAS_FAMILIA = {
    "S7_familia_gusto_vs_facilidad": ["b"],
    "S7_familia_gusto_vs_viabilidad": ["b"],
    "S7_familia_facilidad_vs_viabilidad": ["b"],
}


@pytest.fixture
def ajustes_supabase(settings):
    return settings.model_copy(
        update={
            "sesiones_backend": "supabase",
            "supabase_url": URL,
            "supabase_secret_key": SecretStr(CLAVE),
        }
    )


def test_el_codigo_de_retorno_sobrevive_a_un_reinicio(ajustes_supabase):
    falso = SupabaseFalso()

    with TestClient(
        create_app(ajustes_supabase, cliente_http=falso.cliente())
    ) as primero:
        datos, _ = avanzar(
            primero,
            turno(primero, modo="familia_diferida"),
            {"S2_dificultad": ["ya_tengo_idea"], **DILEMAS_ESTUDIANTE},
        )
    codigo = datos["codigo_retorno"]
    assert codigo

    # "Reinicio": una app nueva, sin nada en memoria, contra la misma base.
    with TestClient(
        create_app(ajustes_supabase, cliente_http=falso.cliente())
    ) as segundo:
        retomado = post(segundo, RETOMAR, {"codigo_retorno": codigo})
        assert retomado["session_id"] == datos["session_id"]
        assert retomado["pregunta"]["id"] == "S7_familia_gusto_vs_facilidad"
        final, _ = avanzar(segundo, retomado, DILEMAS_FAMILIA)
    assert final["family_comparison_note"].endswith(
        "Estas 3 opciones quedan bien para ambos."
    )


def test_eventos_van_a_supabase_sin_texto(ajustes_supabase):
    falso = SupabaseFalso()
    with TestClient(
        create_app(ajustes_supabase, cliente_http=falso.cliente())
    ) as cliente:
        datos, _ = avanzar(cliente, turno(cliente, modo="solo"), hasta="S1_descripcion")
        turno(
            cliente,
            session_id=datos["session_id"],
            message="me gusta dibujar, DNI 45678912",
        )

    eventos = falso.tablas["eventos"]
    assert {e["tipo"] for e in eventos} >= {"respuesta", "texto"}
    todo = json.dumps(falso.tablas)
    # "dibujar" puede estar como etiqueta del vocabulario; la frase escrita no.
    assert "me gusta dibujar" not in todo and "45678912" not in todo


def test_ida_y_vuelta_de_la_sesion(ctx):
    sesion = flujo.nueva_sesion(ctx, modo="solo")
    for respuesta in (
        Respuesta("S0_aviso", ("entendido",)),
        Respuesta("S1_descripcion"),
        Respuesta("S1_certeza", ("2",)),
        Respuesta("S1_confianza", ("3",)),
        Respuesta("S2_dificultad", ("ya_tengo_idea", "dinero")),
    ):
        flujo.responder(sesion, respuesta, ctx)
    flujo.responder(sesion, Respuesta("S3_hipotesis"), ctx)
    flujo.responder_texto(sesion, Extraccion(("dibujar",)), ctx)
    sesion.creada_en = datetime.now(UTC)

    copia = sesion_desde_json(json.loads(json.dumps(sesion_a_json(sesion))))
    assert copia == sesion


def _almacen(falso, reloj=lambda: datetime.now(UTC)):
    return SesionesSupabase(URL, CLAVE, 120, 7, cliente=falso.cliente(), reloj=reloj)


def test_conflicto_de_version(ctx):
    falso = SupabaseFalso()
    almacen = _almacen(falso)
    sesion = flujo.nueva_sesion(ctx)

    async def escenario():
        await almacen.guardar(sesion, 0)
        a = await almacen.obtener(sesion.id)
        b = await almacen.obtener(sesion.id)
        await almacen.guardar(a, a.version)
        with pytest.raises(ConflictoDeVersion):
            await almacen.guardar(b, b.version)  # otro turno guardó antes
        with pytest.raises(ConflictoDeVersion):
            await almacen.guardar(b, 0)  # insertar de nuevo el mismo id

    asyncio.run(escenario())


def test_sesion_vencida_no_se_devuelve_y_se_borra(ctx):
    falso = SupabaseFalso()
    ahora = [datetime.now(UTC)]
    almacen = _almacen(falso, reloj=lambda: ahora[0])
    sesion = flujo.nueva_sesion(ctx)

    async def escenario():
        await almacen.guardar(sesion, 0)
        assert await almacen.obtener(sesion.id) is not None
        ahora[0] += timedelta(minutes=121)  # TTL de 120 minutos
        assert await almacen.obtener(sesion.id) is None

    asyncio.run(escenario())
    assert falso.tablas["sesiones"] == []


def test_cabeceras_segun_el_tipo_de_clave():
    assert "Authorization" not in cabeceras("sb_secret_abc")
    assert cabeceras("eyJhbGciOi.x.y")["Authorization"] == "Bearer eyJhbGciOi.x.y"
