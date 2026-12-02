"""Adaptadores de IA con modelos falsos, sin red (plan-backend §6.6).

Ante tiempo agotado, error o JSON inválido, responde el respaldo de reglas. Se
filtran etiquetas y carreras inventadas; el riesgo final es el mayor; las
reformulaciones con cifras nuevas, llaves o más de 300 caracteres se descartan.
"""

import asyncio
import json
from types import SimpleNamespace

import httpx
import pytest
from apoyo_api import turno
from fastapi.testclient import TestClient
from pydantic import SecretStr

from adapters.outbound import ia_openrouter
from adapters.outbound.catalogo_csv import cargar_riesgo
from adapters.outbound.ia_gemini import IAGemini
from adapters.outbound.ia_openrouter import IAOpenRouter
from adapters.outbound.ia_reglas import (
    AgenteConRespaldo,
    IAReglas,
    reformulacion_valida,
)
from config import BACKEND_DIR
from main import create_app

BASE = "Ingeniería Civil dura 5 años. ¿Sigue siendo una de tus favoritas?"


@pytest.fixture(scope="module")
def listas():
    return cargar_riesgo(BACKEND_DIR / "data" / "riesgo-palabras.yaml")


@pytest.fixture
def comunes(sinonimos, vocabulario, catalogo, listas):
    carreras = catalogo.carreras()
    return {
        "respaldo": IAReglas(sinonimos, vocabulario, carreras, listas),
        "vocabulario": vocabulario,
        "carreras": carreras,
        "listas_riesgo": listas,
        "timeout_segundos": 0.2,
        "reformular": True,
    }


class IAFalsa(AgenteConRespaldo):
    nombre = "falsa"

    def __init__(self, salida, **kwargs):
        super().__init__(**kwargs)
        self.salida = salida
        self.llamadas = 0

    async def _generar(self, sistema, texto, esquema):
        self.llamadas += 1
        if isinstance(self.salida, Exception):
            raise self.salida
        if self.salida == "lento":
            await asyncio.sleep(1)
        return self.salida


def extraccion(etiquetas, carrera_id=None, riesgo="ninguno"):
    return json.dumps(
        {"etiquetas": etiquetas, "carrera_id": carrera_id, "riesgo": riesgo}
    )


def test_filtra_lo_inventado_por_la_ia(comunes):
    ia = IAFalsa(extraccion(["dibujar", "bailar", "dibujar"], "C99"), **comunes)
    resultado = asyncio.run(ia.extraer("me gusta dibujar"))
    assert resultado.etiquetas == ("dibujar",)
    assert resultado.carrera_id is None


def test_el_riesgo_de_las_palabras_gana_si_la_ia_no_lo_ve(comunes):
    ia = IAFalsa(extraccion([], None, "ninguno"), **comunes)
    assert asyncio.run(ia.extraer("en mi casa me pegan")).riesgo == "explicito"


@pytest.mark.parametrize(
    "salida",
    ["lento", "esto no es JSON", httpx.ConnectError("sin red"), RuntimeError("cuota")],
)
def test_ante_cualquier_fallo_responden_las_reglas(comunes, salida):
    ia = IAFalsa(salida, **comunes)
    resultado = asyncio.run(ia.extraer("quiero estudiar Ingeniería Civil"))
    assert resultado.carrera_id == "C07"  # lo encontró el respaldo de reglas


@pytest.mark.parametrize(
    ("nuevo", "esperado"),
    [
        (
            "Ingeniería Civil dura 5 años. ¿Todavía te gusta?",
            "Ingeniería Civil dura 5 años. ¿Todavía te gusta?",
        ),
        ("Ingeniería Civil dura 6 años. ¿Te gusta?", BASE),  # cifra nueva
        ("Ingeniería Civil {dura}. ¿Te gusta?", BASE),  # llaves
        ("a" * 301, BASE),  # demasiado larga
        ("", BASE),
    ],
)
def test_guardas_de_la_reformulacion(comunes, nuevo, esperado):
    ia = IAFalsa(json.dumps({"texto": nuevo}), **comunes)
    assert asyncio.run(ia.reformular(BASE)) == esperado


def test_sin_ia_reformular_no_llama_al_modelo(comunes):
    ia = IAFalsa(json.dumps({"texto": "otra"}), **{**comunes, "reformular": False})
    assert asyncio.run(ia.reformular(BASE)) == BASE
    assert ia.llamadas == 0


def test_openrouter_arma_la_solicitud_con_json_schema(comunes):
    vistas = []

    def responder(request):
        vistas.append(request)
        contenido = extraccion(["dibujar"])
        return httpx.Response(
            200, json={"choices": [{"message": {"content": contenido}}]}
        )

    cliente = httpx.AsyncClient(transport=httpx.MockTransport(responder))
    ia = IAOpenRouter("clave", "modelo/gratis", cliente=cliente, **comunes)
    assert asyncio.run(ia.extraer("me gusta dibujar")).etiquetas == ("dibujar",)

    cuerpo = json.loads(vistas[0].content)
    assert str(vistas[0].url) == ia_openrouter.URL
    assert vistas[0].headers["Authorization"] == "Bearer clave"
    assert cuerpo["model"] == "modelo/gratis"
    assert cuerpo["response_format"]["type"] == "json_schema"


def test_gemini_usa_salida_estructurada(comunes):
    recibido = {}

    async def generate_content(**kwargs):
        recibido.update(kwargs)
        return SimpleNamespace(text=extraccion(["programar"], "C27"))

    ia = IAGemini("clave", "gemini-falso", **comunes)
    ia._cliente = SimpleNamespace(
        aio=SimpleNamespace(models=SimpleNamespace(generate_content=generate_content))
    )
    resultado = asyncio.run(ia.extraer("quiero programar"))

    assert resultado.etiquetas == ("programar",)
    assert resultado.carrera_id == "C27"
    assert recibido["model"] == "gemini-falso"
    assert recibido["config"].response_mime_type == "application/json"
    assert recibido["config"].response_json_schema["additionalProperties"] is False


def test_sin_red_el_turno_sigue(settings, monkeypatch):
    """Con OpenRouter configurado y sin conexión, la API responde con reglas."""

    def sin_red(request):
        raise httpx.ConnectError("sin red")

    original = httpx.AsyncClient
    monkeypatch.setattr(
        ia_openrouter.httpx,
        "AsyncClient",
        lambda: original(transport=httpx.MockTransport(sin_red)),
    )
    ajustes = settings.model_copy(
        update={
            "llm_provider": "openrouter",
            "openrouter_api_key": SecretStr("clave-falsa"),
            "openrouter_model": "modelo/gratis",
        }
    )
    with TestClient(create_app(ajustes)) as cliente:
        datos = turno(cliente, message="quiero estudiar Ingeniería Civil")
        assert datos["pregunta"]["id"] == "S0_aviso"
        assert datos["agent_message"]  # texto base, sin reformular


@pytest.mark.parametrize(
    ("base", "nuevo", "valida"),
    [
        # Guarda 2: pierde todas las tildes.
        (BASE, "Ingenieria Civil dura 5 anos. ¿Te sigue gustando?", False),
        # Guarda 3: agrega un término de estudios que no estaba.
        (
            "Hoy, ¿qué tan claro tienes qué estudiar?",
            "¿Qué tan seguro estás de qué estudiar en la universidad?",
            False,
        ),
        (
            "Hoy, ¿qué tan claro tienes qué estudiar?",
            "¿Qué tan seguro estás de qué carrera técnica estudiar?",
            False,
        ),
        # Si el término ya estaba en el texto base, se puede explicar.
        (
            "Pide examen de admisión. ¿Sigue siendo tu favorita?",
            "Pide examen de admisión, la prueba para entrar. ¿Todavía es tu favorita?",
            True,
        ),
        (
            "Hoy, ¿qué tan claro tienes qué estudiar?",
            "¿Qué tan claro tienes hoy qué estudiar?",
            True,
        ),
    ],
)
def test_guardas_extra_de_la_reformulacion(base, nuevo, valida):
    assert reformulacion_valida(base, nuevo) is valida


class IAQueCambiaTodo:
    """Reformula todo a un texto fijo, para ver qué preguntas se protegen."""

    async def extraer(self, texto):
        from domain.modelos import Extraccion

        return Extraccion()

    async def reformular(self, texto_base):
        return "Texto cambiado por la IA."


def test_s0_y_texto_libre_no_se_reformulan(ctx, catalogo, listas, tmp_path):
    from adapters.outbound.eventos_jsonl import EventosJSONL
    from adapters.outbound.sesiones_memoria import SesionesMemoria
    from application.servicio_orientacion import ServicioOrientacion
    from domain.modelos import Respuesta

    servicio = ServicioOrientacion(
        ctx=ctx,
        perfiles_demo=catalogo.perfiles_demo(),
        sesiones=SesionesMemoria(120, 7),
        eventos=EventosJSONL(tmp_path / "e.jsonl"),
        ia=IAQueCambiaTodo(),
        listas_riesgo=listas,
        codigo_dias=7,
    )

    async def recorrido():
        r = await servicio.turno(modo="solo")
        textos = {r.pregunta.id: r.pregunta.texto}
        r = await servicio.turno(
            r.sesion.id, respuesta=Respuesta("S0_aviso", ("entendido",))
        )
        textos[r.pregunta.id] = r.pregunta.texto
        r = await servicio.turno(r.sesion.id, respuesta=Respuesta("S1_descripcion"))
        textos[r.pregunta.id] = r.pregunta.texto
        return textos

    textos = asyncio.run(recorrido())
    assert textos["S0_aviso"] == ctx.pregunta("S0_aviso").texto
    assert textos["S1_descripcion"].endswith("No pongas tu nombre.")
    assert textos["S1_certeza"] == "Texto cambiado por la IA."  # las demás sí
