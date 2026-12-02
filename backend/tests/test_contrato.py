"""Contrato v0.2 (plan-backend §12, test_contrato.py; docs/api-contract.md)."""

import json
import uuid

import pytest
from apoyo_api import RETOMAR, TURNO, avanzar, post, turno
from fastapi.testclient import TestClient

from adapters.inbound.http import esquemas, mapeo
from config import BACKEND_DIR
from main import create_app


def test_openapi_tiene_las_4_rutas(client):
    rutas = set(client.get("/openapi.json").json()["paths"])
    assert rutas == {
        "/api/v1/health",
        "/api/v1/profiles",
        "/api/v1/orientation/turn",
        "/api/v1/orientation/resume",
    }


def test_perfiles_de_demo(client):
    perfiles = client.get("/api/v1/profiles").json()
    assert [p["id"] for p in perfiles] == [f"P{n:02d}" for n in range(1, 11)]
    assert perfiles[0]["notas"]["Matemática"] == "AD"
    assert perfiles[0]["intereses"] == ["tecnología", "programar", "videojuegos"]


def test_primer_turno_crea_sesion_y_pregunta(client):
    datos = turno(client)
    uuid.UUID(datos["session_id"], version=4)
    assert datos["status"] == "questioning"
    assert datos["pregunta"]["id"] == "S0_aviso"
    assert datos["agent_message"] == datos["pregunta"]["texto"]
    assert datos["quick_replies"] == ["Entendido, empecemos"]


def test_respuesta_a_pregunta_vieja_da_409(client):
    datos = turno(client)
    error = post(
        client,
        TURNO,
        {
            "session_id": datos["session_id"],
            "respuesta": {"pregunta_id": "S2_dificultad", "codigos": ["dinero"]},
        },
        esperado=409,
    )
    assert error["error"]["codigo"] == "pregunta_desfasada"
    detalle = error["error"]["detalle"]
    assert detalle["pregunta_pendiente"] == "S0_aviso"
    # El 409 trae el turno vigente completo para resincronizar la interfaz.
    vigente = esquemas.TurnoRespuesta.model_validate(detalle["turno"])
    assert vigente.session_id == uuid.UUID(datos["session_id"])
    assert vigente.pregunta.id == "S0_aviso"
    assert vigente.agent_message == vigente.pregunta.texto


def test_campo_desconocido_da_422(client):
    error = post(client, TURNO, {"dni": "12345678"}, esperado=422)
    assert error["error"]["codigo"] == "validacion"
    assert "12345678" not in json.dumps(error)  # el valor no se devuelve


def test_codigo_de_opcion_inexistente_da_422(client):
    datos = turno(client)
    error = post(
        client,
        TURNO,
        {
            "session_id": datos["session_id"],
            "respuesta": {"pregunta_id": "S0_aviso", "codigos": ["no_existe"]},
        },
        esperado=422,
    )
    assert error["error"]["codigo"] == "validacion"


def test_sesion_desconocida(client):
    sid = str(uuid.uuid4())
    error = post(
        client,
        TURNO,
        {
            "session_id": sid,
            "respuesta": {"pregunta_id": "S0_aviso", "codigos": ["entendido"]},
        },
        esperado=404,
    )
    assert error["error"]["codigo"] == "sesion_no_encontrada"
    # Compatibilidad v0.1: con `message`, un id desconocido crea la sesión.
    assert (
        turno(client, session_id=sid, message="me gusta dibujar")["session_id"] == sid
    )


def test_turno_vacio_despues_del_primero_da_422(client):
    datos = turno(client)
    post(client, TURNO, {"session_id": datos["session_id"]}, esperado=422)


def test_questioning_siempre_trae_pregunta(client):
    # `avanzar` verifica las invariantes del contrato en cada respuesta.
    datos, vistas = avanzar(client, turno(client), {"S2_dificultad": ["ahora_no"]})
    assert datos["status"] == "ready"
    assert datos["pregunta"] is None
    assert vistas[-1] == "S8_siguiente_paso"


def test_retomar(client):
    post(client, RETOMAR, {"codigo_retorno": "K7M2Q0"}, esperado=422)  # 0 no es válido
    error = post(client, RETOMAR, {"codigo_retorno": "K7M2QX"}, esperado=404)
    assert error["error"]["codigo"] == "codigo_no_encontrado"


def test_cuerpo_muy_grande_da_413(client):
    r = client.post(
        TURNO,
        content=b"{" + b" " * 17_000 + b"}",
        headers={"Content-Type": "application/json"},
    )
    assert r.status_code == 413
    assert r.json()["error"]["codigo"] == "cuerpo_muy_grande"


def test_limite_de_turnos_por_sesion(settings):
    with TestClient(
        create_app(settings.model_copy(update={"limite_turnos_por_minuto": 2}))
    ) as c:
        sid = turno(c)["session_id"]
        cuerpo = {
            "session_id": sid,
            "respuesta": {"pregunta_id": "S0_aviso", "codigos": ["entendido"]},
        }
        post(c, TURNO, cuerpo)
        post(
            c,
            TURNO,
            {**cuerpo, "respuesta": {"pregunta_id": "S0_modo", "codigos": ["solo"]}},
        )
        error = post(c, TURNO, cuerpo, esperado=429)
        assert error["error"]["codigo"] == "demasiadas_solicitudes"


def test_mensaje_responde_texto_corto_y_no_se_guarda(client, settings):
    datos, _ = avanzar(client, turno(client, modo="solo"), hasta="S1_descripcion")
    texto = "Me gusta dibujar y quiero estudiar Arquitectura, mi DNI es 12345678"
    datos = turno(client, session_id=datos["session_id"], message=texto)

    assert datos["pregunta"]["id"] == "S1_certeza"
    assert "dibujar" in datos["updated_profile"]["intereses"]
    registro = settings.eventos_path.read_text(encoding="utf-8")
    assert "dibujar" not in registro and "12345678" not in registro
    eventos = [json.loads(linea) for linea in registro.splitlines()]
    assert {e["tipo"] for e in eventos} >= {"respuesta", "texto"}
    assert set(eventos[0]) == {
        "session_id",
        "momento",
        "version_banco",
        "estado",
        "pregunta_id",
        "tipo",
        "codigos",
        "latencia",
        "ruta",
        "num_etiquetas",
    }


def test_cors_permite_el_frontend(client):
    r = client.options(
        TURNO,
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert r.headers["access-control-allow-origin"] == "http://localhost:5173"


@pytest.mark.parametrize("ruta", ["/api/v1/no-existe"])
def test_ruta_inexistente_con_formato_unico(client, ruta):
    r = client.get(ruta)
    assert r.status_code == 404
    assert r.json()["error"]["codigo"] == "ruta_no_encontrada"


EJEMPLOS = BACKEND_DIR.parent / "docs" / "ejemplos"
ESPERADOS = {
    "turno-pregunta.json",
    "turno-reto.json",
    "turno-recomendaciones.json",
    "turno-aviso-riesgo.json",
    "turno-codigo-retorno.json",
    "turno-familia.json",
    "turno-cierre.json",
    "error-409.json",
}


def test_ejemplos_compartidos_validan_contra_el_contrato():
    """Si falla: corre `python scripts/exportar_openapi.py` y sube docs/ejemplos/."""
    assert {ruta.name for ruta in EJEMPLOS.glob("*.json")} == ESPERADOS
    for ruta in EJEMPLOS.glob("*.json"):
        datos = json.loads(ruta.read_text(encoding="utf-8"))
        if ruta.name == "error-409.json":
            modelo = esquemas.ErrorDesfasada
        elif ruta.name.startswith("error"):
            modelo = esquemas.ErrorRespuesta
        else:
            modelo = esquemas.TurnoRespuesta
        validado = modelo.model_validate(datos)
        # Estricto: ni campos de más ni de menos frente al esquema actual.
        assert validado.model_dump(mode="json") == datos, ruta.name
        if modelo is esquemas.TurnoRespuesta:
            mapeo.verificar_invariantes(validado)


def test_requiere_carrera_solo_en_feedback(client, perfiles_api):
    inicio = turno(client)
    assert all(o["requiere_carrera"] is False for o in inicio["pregunta"]["opciones"])

    datos = turno(client, current_profile=perfiles_api)
    opciones = {
        o["codigo"]: o["requiere_carrera"] for o in datos["pregunta"]["opciones"]
    }
    assert opciones.pop("continuar") is False
    assert all(opciones.values())


@pytest.fixture
def perfiles_api(client):
    perfil = client.get("/api/v1/profiles").json()[0]
    return {k: v for k, v in perfil.items() if k not in ("id", "ciudad")}


def test_reintento_de_un_turno_ya_aplicado_no_lo_procesa_dos_veces(client):
    """Si se pierde la respuesta HTTP y el frontend reintenta, llega 409 con el turno."""
    datos = turno(client)
    cuerpo = {
        "session_id": datos["session_id"],
        "respuesta": {"pregunta_id": "S0_aviso", "codigos": ["entendido"]},
    }
    primero = post(client, TURNO, cuerpo)
    reintento = post(client, TURNO, cuerpo, esperado=409)
    assert reintento["error"]["detalle"]["turno"]["pregunta"] == primero["pregunta"]
