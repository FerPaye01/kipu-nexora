"""Revisión Zero-PII de la Fase 5 (plan-backend §9) y contrato exportado al día.

Si alguien agrega un campo de texto a un modelo que se guarda, la primera prueba
falla: hay que confirmar que no guarda texto libre y sumarlo a la lista.
"""

import importlib.util
import logging
from dataclasses import fields

import pytest
from apoyo_api import avanzar, turno

from config import BACKEND_DIR
from domain.modelos import EventoAnonimo, Perfil, Sesion

# Campos con texto permitidos en lo que se guarda, y por qué no son texto libre.
CAMPOS_DE_TEXTO_REVISADOS = {
    Sesion: {
        "modo": "código del banco",
        "cola": "ids de preguntas",
        "ruta": "código de ruta",
        "banderas": "códigos del banco",
        "respondidas": "ids de preguntas",
        "excluidas": "ids del catálogo",
        "fijadas": "ids del catálogo",
        "recomendaciones": "ids del catálogo",
        "nota_familia": "plantilla con nombres de criterios (familia.py)",
        "familia": "código de S7_compartir",
        "cierre": "código de S8_siguiente_paso",
        "medicion": "claves fijas (certeza_pre…) con valores 1–5",
        "pausa": "ids de preguntas",
        "codigo_retorno": "código aleatorio",
        "estado_actual": "S0…S8",
    },
    Perfil: {
        "etiquetas": "slugs del vocabulario",
        "areas": "áreas del catálogo",
        "notas": "curso del catálogo → AD/A/B/C",
        "presupuesto_codigo": "código de S3_presupuesto",
        "ambicion": "código de S3_ambicion",
        "preocupaciones": "códigos de S3_preocupacion",
        "dificultades": "códigos de S2_dificultad",
        "hipotesis_id": "id del catálogo",
        "hipotesis_estado": "código de S3_contraparte",
        "grado": "solo demo, lista cerrada del contrato",
    },
    EventoAnonimo: {
        "version_banco": "versión del banco",
        "estado": "S0…S8",
        "pregunta_id": "id de pregunta",
        "tipo": "lista cerrada",
        "codigos": "códigos de opciones o ids",
        "latencia": "lista cerrada",
        "ruta": "código de ruta",
    },
}


@pytest.mark.parametrize(
    "modelo", list(CAMPOS_DE_TEXTO_REVISADOS), ids=lambda m: m.__name__
)
def test_ningun_modelo_guardado_tiene_texto_libre_sin_revisar(modelo):
    con_texto = {f.name for f in fields(modelo) if "str" in str(f.type)}
    sin_revisar = con_texto - set(CAMPOS_DE_TEXTO_REVISADOS[modelo])
    assert not sin_revisar, (
        f"Revisar Zero-PII de {modelo.__name__}: {sorted(sin_revisar)}"
    )


def test_el_texto_del_estudiante_no_llega_a_los_logs(client, caplog):
    caplog.set_level(logging.DEBUG)
    datos, _ = avanzar(client, turno(client, modo="solo"), hasta="S1_descripcion")
    turno(
        client,
        session_id=datos["session_id"],
        message="Me llamo Rosa Quispe, DNI 45678912",
    )
    registro = caplog.text
    assert "Rosa" not in registro and "45678912" not in registro


def test_docs_openapi_json_esta_al_dia():
    """Si falla: corre `python scripts/exportar_openapi.py` y sube docs/openapi.json."""
    ruta = BACKEND_DIR / "scripts" / "exportar_openapi.py"
    spec = importlib.util.spec_from_file_location("exportar_openapi", ruta)
    modulo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(modulo)
    publicado = (BACKEND_DIR.parent / "docs" / "openapi.json").read_text(
        encoding="utf-8"
    )
    assert modulo.contrato() == publicado
