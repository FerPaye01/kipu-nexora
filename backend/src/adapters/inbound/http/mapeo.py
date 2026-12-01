"""Dominio → esquemas del contrato (docs/plan-backend.md, §8).

También verifica las invariantes del contrato antes de responder: si alguna
falla, es un error nuestro (500), no del frontend.
"""

from __future__ import annotations

from adapters.inbound.http import esquemas
from application.servicio_orientacion import DatosPerfilDemo, ResultadoTurno
from domain import explicaciones, flujo, motor
from domain.economia import estado_economico, presupuesto_usado
from domain.flujo import Contexto
from domain.modelos import Carrera, Perfil, PerfilDemo, Pregunta, Sesion


def pregunta(p: Pregunta) -> esquemas.Pregunta:
    return esquemas.Pregunta(
        id=p.id,
        tipo=p.tipo,  # type: ignore[arg-type]
        texto=p.texto,
        ayuda=p.ayuda,
        opciones=[
            esquemas.Opcion(
                codigo=o.codigo,
                etiqueta=o.etiqueta,
                descripcion=o.descripcion,
                requiere_carrera=p.tipo == "feedback" and o.requiere_carrera,
            )
            for o in p.opciones
        ],
        min_selecciones=p.min_selecciones,
        max_selecciones=p.max_selecciones,
        permite_saltar=p.permite_saltar,
        permite_texto=p.permite_texto,
    )


def _etiquetas_opciones(ctx: Contexto, pregunta_id: str) -> dict[str, str]:
    return {o.codigo: o.etiqueta for o in ctx.pregunta(pregunta_id).opciones}


def perfil(p: Perfil, ctx: Contexto) -> esquemas.Perfil:
    """Etiquetas → textos, ambición → texto, preocupaciones → textos unidos por "; ".

    Los textos de ambición y preocupación son las etiquetas de sus preguntas en el banco.
    """
    ambicion = _etiquetas_opciones(ctx, "S3_ambicion")
    preocupaciones = _etiquetas_opciones(ctx, "S3_preocupacion")
    return esquemas.Perfil(
        edad=p.edad,
        grado=p.grado,  # type: ignore[arg-type]
        intereses=sorted(ctx.vocabulario.get(e, e) for e in p.etiquetas)[:10],
        notas=dict(p.notas),  # type: ignore[arg-type]
        presupuesto_mensual_soles=p.presupuesto_soles,
        preferencia=ambicion.get(p.ambicion or "", ""),
        preocupacion="; ".join(
            preocupaciones.get(c, c) for c in sorted(p.preocupaciones)
        ),
    )


def recomendacion(
    carrera: Carrera, sesion: Sesion, ctx: Contexto, primer_paso: bool
) -> esquemas.Recomendacion:
    p = sesion.perfil
    avisos = []
    if motor.necesita_aviso_sede(p):
        avisos.append(ctx.banco.avisos.sede)
    if primer_paso:
        avisos.append(ctx.banco.avisos.primer_paso)
    resumen = explicaciones.resumen_familia(carrera, p, avisos)
    return esquemas.Recomendacion(
        career_id=carrera.id,
        nombre=carrera.nombre,
        tipo=carrera.tipo,
        area=carrera.area,
        duracion_anios=carrera.duracion_anios,
        pension_min_soles=carrera.pension_min,
        pension_max_soles=carrera.pension_max,
        origen_dato=carrera.origen_dato,
        estado_economico=estado_economico(carrera, presupuesto_usado(p)),
        viabilidad_economica=explicaciones.viabilidad_economica(carrera, p),
        afinidades_detectadas=explicaciones.afinidades_detectadas(
            carrera, p, ctx.vocabulario
        ),
        por_que_encaja_estudiante=explicaciones.por_que_encaja_estudiante(
            carrera, p, ctx.vocabulario
        ),
        resumen_familia=esquemas.ResumenFamilia(
            inversion_estimada=resumen.inversion_estimada,
            requisitos=resumen.requisitos,
            salidas_laborales=list(resumen.salidas_laborales),
            alerta_o_consejo=resumen.alerta_o_consejo,
        ),
    )


def turno(resultado: ResultadoTurno, ctx: Contexto) -> esquemas.TurnoRespuesta:
    sesion = resultado.sesion
    p = resultado.pregunta
    aviso = None
    if resultado.aviso_riesgo:
        avisos = ctx.banco.avisos
        aviso = esquemas.Aviso(
            texto=avisos.riesgo_texto,
            lineas=[
                esquemas.LineaAyuda(nombre=linea.nombre, descripcion=linea.descripcion)
                for linea in avisos.riesgo_lineas
            ],
        )
    respuesta = esquemas.TurnoRespuesta(
        session_id=sesion.id,
        status=flujo.status(sesion),  # type: ignore[arg-type]
        estado=flujo.estado(sesion),  # type: ignore[arg-type]
        profile_completeness=resultado.completitud,
        updated_profile=perfil(sesion.perfil, ctx),
        agent_message=resultado.agent_message,
        pregunta=pregunta(p) if p else None,
        quick_replies=[o.etiqueta for o in p.opciones] if p else [],
        recommendations=[
            recomendacion(c, sesion, ctx, resultado.primer_paso)
            for c in resultado.recomendaciones
        ],
        family_comparison_note=sesion.nota_familia,
        aviso=aviso,
        codigo_retorno=sesion.codigo_retorno,
    )
    verificar_invariantes(respuesta)
    return respuesta


def verificar_invariantes(r: esquemas.TurnoRespuesta) -> None:
    if r.pregunta is not None and r.pregunta.tipo == "feedback" and r.status != "ready":
        raise RuntimeError("Invariante rota: feedback sin status ready")
    if r.status == "questioning":
        if r.pregunta is None or r.recommendations:
            raise RuntimeError(
                "Invariante rota: questioning sin pregunta o con recomendaciones"
            )
    elif len(r.recommendations) < motor.CANTIDAD_OPCIONES or not all(
        rec.origen_dato and rec.por_que_encaja_estudiante and rec.estado_economico
        for rec in r.recommendations
    ):
        raise RuntimeError("Invariante rota: ready sin 3 recomendaciones completas")


def perfil_demo(d: PerfilDemo) -> esquemas.PerfilDemo:
    return esquemas.PerfilDemo(
        id=d.id,
        edad=d.edad,
        grado=d.grado,
        ciudad=d.ciudad,
        intereses=list(d.intereses),
        fortalezas=list(d.fortalezas),
        notas=dict(d.notas),  # type: ignore[arg-type]
        presupuesto_mensual_soles=d.presupuesto_mensual_soles,
        preferencia=d.preferencia,
        preocupacion=d.preocupacion,
    )


def datos_perfil(p: esquemas.Perfil) -> DatosPerfilDemo:
    return DatosPerfilDemo(
        intereses=tuple(p.intereses),
        notas=dict(p.notas),
        presupuesto_mensual_soles=p.presupuesto_mensual_soles,
        preferencia=p.preferencia,
        preocupacion=p.preocupacion,
        edad=p.edad,
        grado=p.grado,
    )
