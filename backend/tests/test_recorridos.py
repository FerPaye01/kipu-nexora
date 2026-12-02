"""Recorridos por código del flujo S0–S8 (Fase 2 de plan-backend.md).

Criterio de "listo": un recorrido por código llega a S8 en cada una de las 5 rutas.
Además: reglas de ruta, marcadores, S6, riesgo y familia (§5.3 y §5.4).
"""

import pytest

from domain import familia, flujo
from domain.codigos import es_codigo_valido
from domain.modelos import Extraccion, Respuesta

CURSOS_A = {
    "matematica": "A",
    "comunicacion": "A",
    "ciencia_y_tecnologia": "A",
    "ciencias_sociales": "A",
    "ingles": "A",
    "arte_y_cultura": "A",
    "educacion_para_el_trabajo": "A",
}


def respuesta_por_defecto(pregunta):
    """Una respuesta válida cualquiera según el tipo de pregunta."""
    if pregunta.tipo == "texto_corto":
        return Respuesta(pregunta.id)  # se salta
    if pregunta.tipo == "notas_cursos":
        return Respuesta(pregunta.id, valor=CURSOS_A)
    if pregunta.tipo == "escala_5":
        return Respuesta(pregunta.id, ("3",))
    if pregunta.tipo == "dilema":
        return Respuesta(pregunta.id, ("igual",))
    if pregunta.tipo == "swipe":
        return Respuesta(pregunta.id, ("programar", "tecnologia"))
    if pregunta.tipo == "feedback":
        return Respuesta(pregunta.id, ("continuar",))
    if pregunta.id == "S7_compartir":
        return Respuesta(pregunta.id, ("no",))
    return Respuesta(pregunta.id, (pregunta.opciones[0].codigo,))


def recorrer(ctx, sesion, elecciones=None, hasta=None, max_turnos=60):
    """Responde hasta cerrar (o hasta llegar a la pregunta `hasta`).

    `elecciones`: id de pregunta → Respuesta, tupla de códigos o Extraccion
    (para responder un texto_corto como si fuera un message).
    Devuelve la lista de (pregunta, estado mostrado).
    """
    elecciones = elecciones or {}
    vistas = []
    for _ in range(max_turnos):
        pregunta = flujo.pregunta_actual(sesion, ctx)
        if pregunta is None or pregunta.id == hasta:
            return vistas
        vistas.append((pregunta.id, flujo.estado(sesion)))
        eleccion = elecciones.get(pregunta.id)
        if isinstance(eleccion, Extraccion):
            flujo.responder_texto(sesion, eleccion, ctx)
            continue
        if isinstance(eleccion, tuple):
            eleccion = Respuesta(pregunta.id, eleccion)
        flujo.responder(sesion, eleccion or respuesta_por_defecto(pregunta), ctx)
    raise AssertionError(f"El recorrido no terminó: {vistas[-5:]}")


def ids(vistas):
    return [pid for pid, _ in vistas]


# ---------- Criterio de "listo": las 5 rutas llegan a S8 ----------


@pytest.mark.parametrize(
    ("ruta", "dificultad"),
    [
        ("exploracion", ("no_se_que_me_gusta",)),
        ("informacion", ("no_conozco_carreras",)),
        ("conflicto", ("familia_otra_cosa",)),
        ("directa", ("ya_tengo_idea",)),
        ("corta", ("ahora_no",)),
    ],
)
def test_cada_ruta_llega_a_s8(ctx, ruta, dificultad):
    sesion = flujo.nueva_sesion(ctx)
    vistas = recorrer(ctx, sesion, {"S2_dificultad": dificultad})

    assert sesion.ruta == ruta
    assert sesion.cola == []
    assert flujo.estado(sesion) == "S8"
    assert ids(vistas)[-1] == "S8_siguiente_paso"
    assert flujo.status(sesion) == "ready"
    assert len(sesion.recomendaciones) == 3
    dilemas = [pid for pid in ids(vistas) if pid.startswith("S4_")]
    assert dilemas == ([] if ruta == "corta" else list(ctx.banco.rutas.dilemas))


def test_estados_en_orden_y_s5_al_recomendar(ctx):
    sesion = flujo.nueva_sesion(ctx)
    recorrer(
        ctx, sesion, {"S2_dificultad": ("no_conozco_carreras",)}, hasta="S6_feedback"
    )
    assert flujo.estado(sesion) == "S5"  # el turno que trae recomendaciones
    assert flujo.status(sesion) == "ready"


def test_modo_en_el_primer_turno_salta_s0_modo(ctx):
    sesion = flujo.nueva_sesion(ctx, modo="familia_vivo")
    assert "S0_modo" not in sesion.cola
    assert sesion.modo == "familia_vivo"


# ---------- Reglas de ruta (plan §5.3) ----------


def test_exploracion_empieza_por_el_dia_ideal_y_el_gusto_parte_en_1(ctx):
    sesion = flujo.nueva_sesion(ctx)
    vistas = recorrer(ctx, sesion, {"S2_dificultad": ("no_se_que_me_gusta",)})
    s3 = [pid for pid in ids(vistas) if pid.startswith("S3_")]
    assert s3[0] == "S3_dia_ideal"
    # Parte de 1/1/1 y suma 1 a cada criterio en cada "Me da igual".
    assert sesion.puntos == {"gusto": 3, "capacidad": 3, "viabilidad": 3}


def test_dinero_pone_el_presupuesto_primero(ctx):
    sesion = flujo.nueva_sesion(ctx)
    vistas = recorrer(
        ctx,
        sesion,
        {
            "S2_dificultad": ("no_conozco_carreras", "dinero"),
            "S3_presupuesto": ("hasta_700",),
        },
    )
    s3 = [pid for pid in ids(vistas) if pid.startswith("S3_")]
    assert sesion.ruta == "informacion"
    assert s3[0] == "S3_presupuesto"
    assert sesion.perfil.presupuesto_soles == 0
    assert sesion.perfil.presupuesto_codigo == "hasta_700"


def test_directa_con_hipotesis_contraparte_y_coherencia(ctx):
    sesion = flujo.nueva_sesion(ctx)
    notas_c = {**CURSOS_A, "matematica": "C"}
    vistas = recorrer(
        ctx,
        sesion,
        {
            "S2_dificultad": ("ya_tengo_idea",),
            "S3_hipotesis": Extraccion(etiquetas=("construccion",), carrera_id="C07"),
            "S3_contraparte": ("si_sigue",),
            "S3_notas": Respuesta("S3_notas", valor=notas_c),
        },
        hasta="S3_contraparte",
    )
    assert ids(vistas)[ids(vistas).index("S2_dificultad") + 1] == "S3_hipotesis"
    assert flujo.pregunta_actual(sesion, ctx).texto == (
        "Ingeniería Civil dura 5 años y pide examen de admisión. Además, hay opción "
        "pública o con beca y la privada llega a S/ 2,400 al mes. ¿Sigue siendo una de "
        "tus favoritas?"
    )

    vistas = recorrer(
        ctx,
        sesion,
        {
            "S3_contraparte": ("si_sigue",),
            "S3_notas": Respuesta("S3_notas", valor=notas_c),
        },
        hasta="S3_coherencia_notas",
    )
    assert ids(vistas)[-1] == "S3_notas"  # la coherencia va justo después de las notas
    assert flujo.pregunta_actual(sesion, ctx).texto.startswith(
        "Te interesa Ingeniería Civil, que usa bastante Matemática, y me dijiste que en "
        "Matemática sueles sacar C."
    )

    recorrer(ctx, sesion)
    assert sesion.perfil.hipotesis_estado == "confirmada"
    assert "C07" in sesion.recomendaciones


# ---------- Validación (plan §5.3) ----------


def test_pregunta_vieja_es_desfasada_y_no_cambia_la_sesion(ctx):
    sesion = flujo.nueva_sesion(ctx)
    with pytest.raises(flujo.PreguntaDesfasada) as error:
        flujo.responder(sesion, Respuesta("S2_dificultad", ("dinero",)), ctx)
    assert error.value.pendiente == "S0_aviso"
    assert sesion.cola[0] == "S0_aviso"


@pytest.mark.parametrize(
    "respuesta",
    [
        Respuesta("S2_dificultad", ("no_existe",)),
        Respuesta("S2_dificultad", ("dinero", "ahora_no", "ya_tengo_idea")),  # máximo 2
        Respuesta("S2_dificultad", ("dinero",), career_id="C01"),
    ],
)
def test_respuestas_invalidas(ctx, respuesta):
    sesion = flujo.nueva_sesion(ctx)
    recorrer(ctx, sesion, hasta="S2_dificultad")
    with pytest.raises(flujo.RespuestaInvalida):
        flujo.responder(sesion, respuesta, ctx)
    assert sesion.cola[0] == "S2_dificultad"


def test_notas_con_curso_o_nota_inexistente(ctx):
    sesion = flujo.nueva_sesion(ctx)
    recorrer(ctx, sesion, {"S2_dificultad": ("no_conozco_carreras",)}, hasta="S3_notas")
    with pytest.raises(flujo.RespuestaInvalida):
        flujo.responder(sesion, Respuesta("S3_notas", valor={"musica": "AD"}), ctx)


# ---------- S6: retroalimentación (logica §4.2) ----------


@pytest.fixture
def en_s6(ctx):
    sesion = flujo.nueva_sesion(ctx)
    recorrer(
        ctx, sesion, {"S2_dificultad": ("no_conozco_carreras",)}, hasta="S6_feedback"
    )
    return sesion


def _carrera_de(ctx, sesion, duracion):
    return next(
        cid
        for cid in sesion.recomendaciones
        if ctx.carrera(cid).duracion_anios == duracion
    )


def test_muy_larga_quita_y_explica(ctx, en_s6):
    larga = _carrera_de(ctx, en_s6, 5)
    resultado = flujo.responder(
        en_s6, Respuesta("S6_feedback", ("muy_larga",), career_id=larga), ctx
    )
    assert resultado.mensaje.startswith(
        f"Quité las de 5 años o más porque dijiste que {ctx.carrera(larga).nombre} es muy larga."
    )
    assert all(ctx.carrera(cid).duracion_anios < 5 for cid in en_s6.recomendaciones)
    assert en_s6.cola == ["S6_feedback"]
    assert flujo.estado(en_s6) == "S6"


def test_restriccion_que_deja_menos_de_3_se_deshace(ctx, en_s6):
    corta = _carrera_de(ctx, en_s6, 3)
    antes = list(en_s6.recomendaciones)
    resultado = flujo.responder(
        en_s6, Respuesta("S6_feedback", ("muy_larga",), career_id=corta), ctx
    )
    assert resultado.cambio.deshecho
    assert resultado.mensaje.endswith("quedarían menos de 3 opciones para comparar.")
    assert en_s6.recomendaciones == antes


def test_me_interesa_la_fija_y_mas_info_no_cambia_el_orden(ctx, en_s6):
    tercera = en_s6.recomendaciones[2]
    flujo.responder(
        en_s6, Respuesta("S6_feedback", ("me_interesa",), career_id=tercera), ctx
    )
    assert en_s6.recomendaciones[0] == tercera

    antes = list(en_s6.recomendaciones)
    resultado = flujo.responder(
        en_s6, Respuesta("S6_feedback", ("quiero_mas_info",), career_id=tercera), ctx
    )
    assert resultado.mensaje.startswith(f"{ctx.carrera(tercera).nombre} dura ")
    assert en_s6.recomendaciones == antes


def test_feedback_con_carrera_no_recomendada(ctx, en_s6):
    otra = next(c.id for c in ctx.carreras if c.id not in en_s6.recomendaciones)
    with pytest.raises(flujo.RespuestaInvalida):
        flujo.responder(
            en_s6, Respuesta("S6_feedback", ("muy_dificil",), career_id=otra), ctx
        )


# ---------- Protocolo de riesgo (plan §5.3) ----------


def test_r_presion_explicito_pausa_y_seguir_vuelve(ctx):
    sesion = flujo.nueva_sesion(ctx)
    recorrer(ctx, sesion, {"S2_dificultad": ("familia_otra_cosa",)}, hasta="R_presion")
    pendiente = sesion.cola[1]

    resultado = flujo.responder(sesion, Respuesta("R_presion", ("me_gritan",)), ctx)
    assert resultado.aviso_riesgo
    assert sesion.cola == ["R_continuar"]
    assert flujo.estado(sesion) == "S2"  # las R_ mantienen el último estado

    flujo.responder(sesion, Respuesta("R_continuar", ("seguir",)), ctx)
    assert sesion.cola[0] == pendiente


def test_pausar_emite_codigo_y_conserva_la_pregunta(ctx):
    sesion = flujo.nueva_sesion(ctx)
    recorrer(ctx, sesion, {"S2_dificultad": ("no_conozco_carreras",)}, hasta="S3_notas")
    flujo.marcar_riesgo(sesion, "explicito", ctx)
    resultado = flujo.responder(sesion, Respuesta("R_continuar", ("pausar",)), ctx)

    assert es_codigo_valido(sesion.codigo_retorno)
    assert resultado.mensaje == (
        f"Está bien parar. Guarda tu código {sesion.codigo_retorno}; cuando quieras, "
        "seguimos donde te quedaste."
    )
    assert sesion.cola[0] == "S3_notas"


def test_riesgo_ambiguo_pregunta_una_sola_vez(ctx):
    sesion = flujo.nueva_sesion(ctx)
    flujo.marcar_riesgo(sesion, "ambiguo", ctx)
    flujo.marcar_riesgo(sesion, "ambiguo", ctx)
    assert sesion.cola.count("R_presion") == 1


# ---------- Familia (plan §5.4) ----------

DILEMAS_ESTUDIANTE = {
    "S4_gusto_vs_facilidad": ("a",),
    "S4_gusto_vs_viabilidad": ("a",),
    "S4_facilidad_vs_viabilidad": ("igual",),
}
DILEMAS_FAMILIA = {
    "S7_familia_gusto_vs_facilidad": ("b",),
    "S7_familia_gusto_vs_viabilidad": ("b",),
    "S7_familia_facilidad_vs_viabilidad": ("b",),
}
NOTA_ESPERADA = (
    "Coinciden en que se le dé fácil. Para el estudiante pesa más que le guste; para la "
    "familia, el costo y el tiempo. Estas 3 opciones quedan bien para ambos."
)


def test_conflicto_familiar_en_vivo(ctx):
    sesion = flujo.nueva_sesion(ctx)
    recorrer(
        ctx,
        sesion,
        {
            "S2_dificultad": ("familia_otra_cosa",),
            "R_presion": ("tenso",),
            **DILEMAS_ESTUDIANTE,
            "S7_compartir": ("ahora",),
            **DILEMAS_FAMILIA,
        },
    )
    assert sesion.ruta == "conflicto"
    assert sesion.nota_familia == NOTA_ESPERADA
    assert len(sesion.recomendaciones) == 3
    assert flujo.estado(sesion) == "S8"


def test_familia_diferida_con_codigo_de_retorno(ctx):
    sesion = flujo.nueva_sesion(ctx, modo="familia_diferida")
    recorrer(ctx, sesion, {"S2_dificultad": ("ya_tengo_idea",), **DILEMAS_ESTUDIANTE})
    assert es_codigo_valido(sesion.codigo_retorno)
    assert sesion.nota_familia is None

    flujo.preparar_retorno(sesion, ctx)
    assert sesion.cola == list(ctx.banco.rutas.dilemas_familia)
    recorrer(ctx, sesion, DILEMAS_FAMILIA)
    assert sesion.nota_familia == NOTA_ESPERADA
    assert flujo.estado(sesion) == "S8"


@pytest.mark.parametrize(
    ("pesos_f", "nota"),
    [
        (
            {"gusto": 0.4, "capacidad": 0.3, "viabilidad": 0.3},
            (
                "Coinciden en que le guste, que se le dé fácil y el costo y el tiempo. "
                "Estas 3 opciones quedan bien para ambos."
            ),
        ),
        (
            {"gusto": 0.2, "capacidad": 0.4, "viabilidad": 0.4},
            (
                "Coinciden en que se le dé fácil y el costo y el tiempo. Para el estudiante "
                "pesa más que le guste. Estas 3 opciones quedan bien para ambos."
            ),
        ),
    ],
)
def test_nota_comparativa(pesos_f, nota):
    pesos_e = {"gusto": 0.4, "capacidad": 0.3, "viabilidad": 0.3}
    assert familia.nota_comparativa(pesos_e, pesos_f) == nota


# ---------- NEXI Challenges (S3_reto, aprobado el 02-12) ----------


def test_reto_suma_gustos_antes_de_recomendar(ctx):
    sesion = flujo.nueva_sesion(ctx)
    vistas = recorrer(
        ctx,
        sesion,
        {"S2_dificultad": ("ya_tengo_idea",), "S3_reto": ("espacial_disena", "crear")},
        hasta="S6_feedback",
    )
    s3 = [pid for pid in ids(vistas) if pid.startswith("S3_")]
    assert s3[-1] == "S3_reto"  # al final de S3, antes de los dilemas
    assert {"diseno", "construccion", "creatividad"} <= sesion.perfil.etiquetas
    assert sesion.puntos is not None  # luego vinieron los dilemas y la recomendación


def test_reto_se_puede_saltar_y_no_aparece_en_la_ruta_corta(ctx):
    sesion = flujo.nueva_sesion(ctx)
    recorrer(ctx, sesion, {"S2_dificultad": ("no_conozco_carreras",)}, hasta="S3_reto")
    flujo.responder(sesion, Respuesta("S3_reto"), ctx)  # saltar: codigos []
    assert sesion.cola[0] != "S3_reto"

    corta = flujo.nueva_sesion(ctx)
    vistas = recorrer(ctx, corta, {"S2_dificultad": ("ahora_no",)})
    assert "S3_reto" not in ids(vistas)


def test_reto_acepta_los_siete_codigos_y_no_duplica_gustos(ctx):
    codigos = (
        "logica_conecta",
        "espacial_disena",
        "emprende_primer",
        "resolver",
        "crear",
        "decidir",
        "planificar",
    )
    assert {o.codigo for o in ctx.pregunta("S3_reto").opciones} == set(codigos)

    sesion = flujo.nueva_sesion(ctx)
    recorrer(ctx, sesion, {"S2_dificultad": ("no_conozco_carreras",)}, hasta="S3_reto")
    antes = set(sesion.perfil.etiquetas)
    flujo.responder(sesion, Respuesta("S3_reto", codigos), ctx)
    nuevas = sesion.perfil.etiquetas - antes

    # resolver_problemas llega por logica_conecta y por resolver: cuenta una sola vez
    # (el perfil es un conjunto). decidir no suma nada.
    assert nuevas <= {
        "resolver_problemas",
        "analizar",
        "diseno",
        "construccion",
        "emprender",
        "negocios",
        "creatividad",
        "organizar",
    }
    assert "liderar" not in sesion.perfil.etiquetas - antes
    assert isinstance(sesion.perfil.etiquetas, set)


def test_reto_solo_decidir_no_cambia_gustos(ctx):
    sesion = flujo.nueva_sesion(ctx)
    recorrer(ctx, sesion, {"S2_dificultad": ("no_conozco_carreras",)}, hasta="S3_reto")
    antes = set(sesion.perfil.etiquetas)
    flujo.responder(sesion, Respuesta("S3_reto", ("decidir",)), ctx)
    assert sesion.perfil.etiquetas == antes


def test_retomar_familia_a_medias_no_repite_dilemas(ctx):
    """Bug reportado por el frontend (02-12): retomar reiniciaba los dilemas de familia."""
    sesion = flujo.nueva_sesion(ctx, modo="familia_diferida")
    recorrer(ctx, sesion, {"S2_dificultad": ("ya_tengo_idea",), **DILEMAS_ESTUDIANTE})
    familia = list(ctx.banco.rutas.dilemas_familia)

    flujo.preparar_retorno(sesion, ctx)
    flujo.responder(
        sesion, Respuesta(familia[0], ("b",)), ctx
    )  # la familia responde 1 de 3
    puntos = dict(sesion.puntos_familia)

    flujo.preparar_retorno(sesion, ctx)  # vuelve a entrar con el código
    assert sesion.cola == familia[1:]  # sigue donde se quedó
    assert sesion.puntos_familia == puntos  # no se suma dos veces

    recorrer(ctx, sesion, DILEMAS_FAMILIA)
    assert sesion.nota_familia == NOTA_ESPERADA
