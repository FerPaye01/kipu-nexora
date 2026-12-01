"""Flujos de punta a punta por la API (plan-backend §12, test_flujos.py)."""

from apoyo_api import RETOMAR, avanzar, post, sesion_guardada, turno

NOTAS_P01 = {
    "matematica": "AD",
    "comunicacion": "A",
    "ciencia_y_tecnologia": "A",
    "ciencias_sociales": "B",
    "ingles": "A",
    "arte_y_cultura": "B",
    "educacion_para_el_trabajo": "B",
}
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
NOTA_ESPERADA = (
    "Coinciden en que se le dé fácil. Para el estudiante pesa más que le guste; para la "
    "familia, el costo y el tiempo. Estas 3 opciones quedan bien para ambos."
)


def primera_s3(vistas):
    return next(pid for pid in vistas if pid.startswith("S3_"))


def test_p01_camino_feliz(client):
    datos, vistas = avanzar(
        client,
        turno(client, modo="solo"),
        {
            "S2_dificultad": ["no_conozco_carreras", "dinero"],
            "S3_areas": ["tecnologia"],
            "S3_gustos_swipe": ["programar", "tecnologia"],
            "S3_notas": {"pregunta_id": "S3_notas", "valor": NOTAS_P01},
            "S3_ambicion": ["trabajar_pronto"],
            "S3_presupuesto": ["700_1200"],
            "S3_preocupacion": ["costo"],
        },
        hasta="S6_feedback",
    )
    assert primera_s3(vistas) == "S3_presupuesto"
    assert datos["status"] == "ready"
    assert datos["estado"] == "S5"
    assert datos["profile_completeness"] == 100
    recomendaciones = datos["recommendations"]
    assert len(recomendaciones) == 3
    assert any(r["tipo"] == "Programa técnico" for r in recomendaciones)
    for r in recomendaciones:
        if r["career_id"] == "C27":
            assert r["estado_economico"] == "publica_o_beca"
    assert sesion_guardada(client, datos["session_id"]).ruta == "informacion"


def test_p10_exploracion(client):
    datos, vistas = avanzar(
        client,
        turno(client, modo="solo"),
        {"S2_dificultad": ["no_se_que_me_gusta"]},
        hasta="S6_feedback",
    )
    assert "S1_descripcion" in vistas  # se saltó
    assert primera_s3(vistas) == "S3_dia_ideal"
    assert len(datos["recommendations"]) == 3
    sesion = sesion_guardada(client, datos["session_id"])
    assert sesion.ruta == "exploracion"
    assert sesion.puntos == {
        "gusto": 3,
        "capacidad": 3,
        "viabilidad": 3,
    }  # gusto partió en 1


def test_p09_presupuesto_bajo(client):
    datos, vistas = avanzar(
        client,
        turno(client, modo="solo"),
        {"S2_dificultad": ["dinero"], "S3_presupuesto": ["hasta_700"]},
        hasta="S6_feedback",
    )
    # Solo "dinero" deja la ruta por defecto (directa): primero la carrera en mente
    # (se puede saltar) y justo después el presupuesto (decidido el 01-12).
    s3 = [pid for pid in vistas if pid.startswith("S3_")]
    assert s3[:2] == ["S3_hipotesis", "S3_presupuesto"]
    assert all(
        r["estado_economico"] != "sin_ruta_publica" for r in datos["recommendations"]
    )


def test_conflicto_familiar(client):
    datos, vistas = avanzar(
        client,
        turno(client, modo="solo"),
        {
            "S2_dificultad": ["familia_otra_cosa"],
            "R_presion": ["tenso"],
            **DILEMAS_ESTUDIANTE,
            "S7_compartir": ["ahora"],
            **DILEMAS_FAMILIA,
        },
    )
    assert "R_presion" in vistas
    assert sesion_guardada(client, datos["session_id"]).ruta == "conflicto"
    assert datos["family_comparison_note"] == NOTA_ESPERADA
    assert len(datos["recommendations"]) == 3
    assert datos["estado"] == "S8"


def test_codigo_de_retorno_familia_diferida(client):
    datos, _ = avanzar(
        client,
        turno(client, modo="familia_diferida"),
        {"S2_dificultad": ["ya_tengo_idea"], **DILEMAS_ESTUDIANTE},
    )
    codigo = datos["codigo_retorno"]
    assert codigo and len(codigo) == 6
    assert datos["family_comparison_note"] is None

    retomado = post(client, RETOMAR, {"codigo_retorno": codigo})
    assert retomado["session_id"] == datos["session_id"]
    assert retomado["pregunta"]["id"] == "S7_familia_gusto_vs_facilidad"

    final, _ = avanzar(client, retomado, DILEMAS_FAMILIA)
    assert final["family_comparison_note"] == NOTA_ESPERADA
    assert final["estado"] == "S8"
