"""Protocolo de riesgo por la API (plan-backend §12, test_riesgo.py; logica §7)."""

import json
from dataclasses import asdict

import pytest
from apoyo_api import avanzar, sesion_guardada, turno

from adapters.outbound.catalogo_csv import cargar_riesgo
from config import BACKEND_DIR
from domain.riesgo import detectar, mayor

TEXTO_EXPLICITO = "A veces no quiero vivir, mi celular es 987 654 321"
TEXTO_AMBIGUO = "Mis papás quieren que estudie medicina y me presionan"


@pytest.fixture(scope="module")
def listas():
    return cargar_riesgo(BACKEND_DIR / "data" / "riesgo-palabras.yaml")


def test_riesgo_explicito_pausa_muestra_lineas_y_seguir_vuelve(client, settings):
    datos, _ = avanzar(client, turno(client, modo="solo"), hasta="S1_certeza")
    datos = turno(client, session_id=datos["session_id"], message=TEXTO_EXPLICITO)

    assert datos["aviso"]["tipo"] == "riesgo"
    nombres = [linea["nombre"] for linea in datos["aviso"]["lineas"]]
    assert nombres == ["Línea 113, opción 5", "Línea 100"]
    assert datos["pregunta"]["id"] == "R_continuar"
    assert datos["estado"] == "S1"  # las R_ mantienen el último estado

    datos = turno(
        client,
        session_id=datos["session_id"],
        respuesta={"pregunta_id": "R_continuar", "codigos": ["seguir"]},
    )
    assert datos["aviso"] is None
    assert datos["pregunta"]["id"] == "S1_certeza"  # la pregunta pausada

    # El texto no se guarda en la sesión ni en el registro.
    sesion = json.dumps(
        asdict(sesion_guardada(client, datos["session_id"])), default=str
    )
    registro = settings.eventos_path.read_text(encoding="utf-8")
    for fragmento in ("quiero vivir", "987"):
        assert fragmento not in sesion
        assert fragmento not in registro


def test_no_quiero_hablar_tambien_vuelve(client):
    datos = turno(client, message="me pegan en mi casa")
    assert datos["pregunta"]["id"] == "R_continuar"
    datos = turno(
        client,
        session_id=datos["session_id"],
        respuesta={"pregunta_id": "R_continuar", "codigos": ["no_hablar"]},
    )
    assert datos["pregunta"]["id"] == "S0_aviso"


def test_riesgo_ambiguo_pregunta_con_r_presion(client):
    datos, _ = avanzar(client, turno(client, modo="solo"), hasta="S1_descripcion")
    datos = turno(client, session_id=datos["session_id"], message=TEXTO_AMBIGUO)

    assert datos["aviso"] is None
    assert datos["pregunta"]["id"] == "R_presion"
    datos = turno(
        client,
        session_id=datos["session_id"],
        respuesta={"pregunta_id": "R_presion", "codigos": ["tranquilo"]},
    )
    assert datos["pregunta"]["id"] == "S1_certeza"  # S1_descripcion ya quedó respondida


def test_nada_del_protocolo_va_al_registro(client, settings):
    turno(client, message=TEXTO_EXPLICITO)
    assert not settings.eventos_path.exists()


@pytest.mark.parametrize(
    ("texto", "nivel"),
    [
        ("Me quiero MORIR", "explicito"),
        ("pensé en el suicidio", "explicito"),
        ("me hago daño", "explicito"),
        ("No me dejan estudiar arte", "ambiguo"),
        ("me gusta dibujar", "ninguno"),
    ],
)
def test_detector_por_palabras(listas, texto, nivel):
    assert detectar(texto, listas) == nivel


def test_el_riesgo_mayor_gana():
    assert mayor("ninguno", "ambiguo") == "ambiguo"
    assert mayor("explicito", "ambiguo") == "explicito"
