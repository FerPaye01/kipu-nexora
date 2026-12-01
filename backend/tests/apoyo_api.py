"""Ayudas para recorrer el flujo por la API en las pruebas."""

import asyncio
from uuid import UUID

TURNO = "/api/v1/orientation/turn"
RETOMAR = "/api/v1/orientation/resume"

CURSOS_A = {
    "matematica": "A",
    "comunicacion": "A",
    "ciencia_y_tecnologia": "A",
    "ciencias_sociales": "A",
    "ingles": "A",
    "arte_y_cultura": "A",
    "educacion_para_el_trabajo": "A",
}


def verificar_invariantes(datos):
    if datos["status"] == "questioning":
        assert datos["pregunta"] is not None
        assert datos["recommendations"] == []
    else:
        assert len(datos["recommendations"]) >= 3


def post(client, ruta, cuerpo, esperado=200):
    r = client.post(ruta, json=cuerpo)
    assert r.status_code == esperado, r.json()
    datos = r.json()
    if esperado == 200:
        verificar_invariantes(datos)
    return datos


def turno(client, **cuerpo):
    return post(client, TURNO, cuerpo)


def respuesta_por_defecto(p):
    if p["tipo"] == "texto_corto":
        return {"pregunta_id": p["id"], "codigos": []}
    if p["tipo"] == "notas_cursos":
        return {"pregunta_id": p["id"], "valor": CURSOS_A}
    codigo = {
        "escala_5": "3",
        "dilema": "igual",
        "feedback": "continuar",
    }.get(p["tipo"])
    if p["tipo"] == "swipe":
        return {"pregunta_id": p["id"], "codigos": ["programar", "tecnologia"]}
    if p["id"] == "S7_compartir":
        codigo = "no"
    return {"pregunta_id": p["id"], "codigos": [codigo or p["opciones"][0]["codigo"]]}


def avanzar(client, datos, elecciones=None, hasta=None, max_turnos=60):
    """Responde desde `datos` hasta cerrar o hasta la pregunta `hasta`.

    `elecciones`: id de pregunta → lista de códigos o dict de `respuesta`.
    Devuelve (últimos datos, ids de las preguntas mostradas).
    """
    elecciones = elecciones or {}
    vistas = []
    for _ in range(max_turnos):
        p = datos["pregunta"]
        if p is None or p["id"] == hasta:
            return datos, vistas
        vistas.append(p["id"])
        eleccion = elecciones.get(p["id"])
        if isinstance(eleccion, list):
            eleccion = {"pregunta_id": p["id"], "codigos": eleccion}
        datos = turno(
            client,
            session_id=datos["session_id"],
            respuesta=eleccion or respuesta_por_defecto(p),
        )
    raise AssertionError(f"El recorrido no terminó: {vistas[-5:]}")


def sesion_guardada(client, session_id):
    servicio = client.app.state.deps.servicio
    return asyncio.run(servicio.sesiones.obtener(UUID(session_id)))
