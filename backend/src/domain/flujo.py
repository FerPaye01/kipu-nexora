"""Máquina de estados S0–S8 (docs/plan-backend.md, §5.3).

El banco define las preguntas y las rutas; aquí se decide qué preguntar después.
Python puro: la capa de aplicación (Fase 3) guarda la sesión, registra eventos
y arma la respuesta HTTP.
"""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from dataclasses import dataclass, field, replace
from uuid import UUID

from domain import explicaciones, familia, motor, retroalimentacion
from domain.codigos import nuevo_codigo
from domain.gustos import afinidad
from domain.modelos import (
    Banco,
    Carrera,
    Criterio,
    Extraccion,
    NivelRiesgo,
    Pregunta,
    Respuesta,
    Sesion,
)
from domain.pesos import aplicar_dilema, normalizar, puntos_iniciales
from domain.retroalimentacion import CambioExplicado

NOTAS_RESPUESTA = frozenset({"AD", "A", "B", "C", "no_se"})
PRESION = "R_presion"
CONTINUAR = "R_continuar"
MENSAJE_PAUSA = "Está bien parar. Guarda tu código {codigo}; cuando quieras, seguimos donde te quedaste."
MENSAJE_TEXTO_FUERA_DE_LUGAR = "Gracias por contarme. Sigamos con esta pregunta."


# ---------- Errores de negocio (la Fase 3 les pone su código HTTP) ----------


class ErrorDeFlujo(Exception):
    pass


class PreguntaDesfasada(ErrorDeFlujo):
    """Se respondió una pregunta que no es la pendiente (409)."""

    def __init__(self, pendiente: str | None) -> None:
        super().__init__(f"La pregunta pendiente es {pendiente}")
        self.pendiente = pendiente
        self.session_id: UUID | None = None  # lo pone la aplicación para armar el 409


class RespuestaInvalida(ErrorDeFlujo):
    """Códigos, cantidad o datos inválidos para la pregunta (422)."""

    def __init__(
        self, mensaje: str, detalle: Mapping[str, object] | None = None
    ) -> None:
        super().__init__(mensaje)
        self.mensaje = mensaje
        self.detalle = dict(detalle or {})


# ---------- Contexto y resultado ----------


@dataclass(frozen=True)
class Contexto:
    """Datos fijos que necesita el flujo: banco y catálogo."""

    banco: Banco
    carreras: tuple[Carrera, ...]
    vocabulario: Mapping[str, str]
    cursos: Mapping[str, str]  # slug → nombre
    _por_id: dict[str, Carrera] = field(init=False, repr=False)

    def __post_init__(self) -> None:
        object.__setattr__(self, "_por_id", {c.id: c for c in self.carreras})

    def carrera(self, carrera_id: str | None) -> Carrera | None:
        return self._por_id.get(carrera_id) if carrera_id else None

    def pregunta(self, pregunta_id: str) -> Pregunta:
        return self.banco.preguntas[pregunta_id]


@dataclass
class Resultado:
    """Lo que pasó en el turno, además del nuevo estado de la sesión."""

    mensaje: str | None = None  # texto especial: S5, cambio en S6, pausa
    aviso_riesgo: bool = False
    cambio: CambioExplicado | None = None
    recomendo: bool = False  # se calcularon recomendaciones en este turno


# ---------- Inicio y consultas ----------


def nueva_sesion(ctx: Contexto, modo: str | None = None) -> Sesion:
    """`cola = rutas.inicio`. Si el primer turno trae `modo`, se salta S0_modo."""
    sesion = Sesion(cola=list(ctx.banco.rutas.inicio))
    if modo is not None:
        sesion.modo = modo
        sesion.cola = [q for q in sesion.cola if q != "S0_modo"]
    _actualizar_estado(sesion, ctx)
    return sesion


def pregunta_actual(sesion: Sesion, ctx: Contexto) -> Pregunta | None:
    """La pregunta pendiente con sus marcadores llenos (datos del catálogo)."""
    if not sesion.cola:
        return None
    pregunta = ctx.pregunta(sesion.cola[0])
    if not pregunta.marcadores:
        return pregunta
    carrera = ctx.carrera(sesion.perfil.hipotesis_id)
    if carrera is None:
        return pregunta
    if pregunta.id == "S3_contraparte":
        valores = explicaciones.marcadores_contraparte(carrera)
    else:
        valores = explicaciones.marcadores_coherencia(carrera, sesion.perfil)
    return replace(pregunta, texto=pregunta.texto.format(**valores))


def estado(sesion: Sesion) -> str:
    return sesion.estado_actual


def status(sesion: Sesion) -> str:
    """`ready` si ya hay ≥ 3 recomendaciones; si no, `questioning`."""
    return (
        "ready"
        if len(sesion.recomendaciones) >= motor.CANTIDAD_OPCIONES
        else "questioning"
    )


def pesos_estudiante(sesion: Sesion) -> dict[Criterio, float]:
    puntos = sesion.puntos or puntos_iniciales("gusto_incierto" in sesion.banderas)
    return normalizar(puntos)


def dilemas_completos(sesion: Sesion, ctx: Contexto) -> bool:
    return all(q in sesion.respondidas for q in ctx.banco.rutas.dilemas)


# ---------- Validación (antes de aplicar) ----------


def validar(sesion: Sesion, respuesta: Respuesta, ctx: Contexto) -> None:
    if not sesion.cola or respuesta.pregunta_id != sesion.cola[0]:
        raise PreguntaDesfasada(sesion.cola[0] if sesion.cola else None)
    pregunta = ctx.pregunta(sesion.cola[0])
    codigos = list(respuesta.codigos)

    if respuesta.valor is not None and pregunta.tipo != "notas_cursos":
        raise RespuestaInvalida(
            "Esta pregunta no lleva notas.", {"valor": "no corresponde"}
        )
    if respuesta.career_id is not None and pregunta.tipo != "feedback":
        raise RespuestaInvalida(
            "Esta pregunta no lleva carrera.", {"career_id": "no corresponde"}
        )

    if pregunta.tipo == "texto_corto":
        if codigos or not pregunta.permite_saltar:
            raise RespuestaInvalida(
                "Esta pregunta se responde escribiendo o se salta.",
                {"codigos": "deben ir vacíos"},
            )
        return
    if pregunta.tipo == "notas_cursos":
        if codigos:
            raise RespuestaInvalida(
                "Las notas van en `valor`.", {"codigos": "deben ir vacíos"}
            )
        if respuesta.valor is None:
            if not pregunta.permite_saltar:
                raise RespuestaInvalida("Faltan las notas.", {"valor": "obligatorio"})
            return
        cursos_malos = [c for c in respuesta.valor if c not in ctx.cursos]
        notas_malas = [n for n in respuesta.valor.values() if n not in NOTAS_RESPUESTA]
        if cursos_malos or notas_malas:
            raise RespuestaInvalida(
                "Hay cursos o notas que no existen.",
                {"cursos": cursos_malos, "notas": notas_malas},
            )
        return

    desconocidos = [c for c in codigos if pregunta.opcion(c) is None]
    if desconocidos:
        raise RespuestaInvalida(
            "Hay opciones que no existen.", {"codigos": desconocidos}
        )
    if len(codigos) != len(set(codigos)):
        raise RespuestaInvalida("Hay opciones repetidas.", {"codigos": codigos})
    if not codigos:
        if not pregunta.permite_saltar:
            raise RespuestaInvalida("Elige una opción.", {"codigos": "obligatorio"})
        return
    if not pregunta.min_selecciones <= len(codigos) <= pregunta.max_selecciones:
        raise RespuestaInvalida(
            f"Elige entre {pregunta.min_selecciones} y {pregunta.max_selecciones} opciones.",
            {"codigos": len(codigos)},
        )
    if pregunta.tipo == "feedback":
        opcion = pregunta.opcion(codigos[0])
        assert opcion is not None
        if (
            opcion.requiere_carrera
            and respuesta.career_id not in sesion.recomendaciones
        ):
            raise RespuestaInvalida(
                "Elige una de las carreras recomendadas.",
                {"career_id": respuesta.career_id},
            )


# ---------- Turnos ----------


def responder(sesion: Sesion, respuesta: Respuesta, ctx: Contexto) -> Resultado:
    """Valida, aplica y avanza. Si la validación falla, la sesión no cambia."""
    validar(sesion, respuesta, ctx)
    return _procesar(
        sesion, ctx, respuesta.codigos, respuesta.valor, respuesta.career_id
    )


def responder_texto(sesion: Sesion, extraccion: Extraccion, ctx: Contexto) -> Resultado:
    """Un `message` ya convertido en `Extraccion` (el texto nunca llega aquí).

    Si la pregunta actual es `texto_corto`, el texto la responde. Si no, las
    etiquetas se suman al perfil y se repite la pregunta actual.
    """
    if not sesion.cola:
        raise PreguntaDesfasada(None)
    pregunta = ctx.pregunta(sesion.cola[0])
    if pregunta.tipo == "texto_corto":
        return _procesar(sesion, ctx, (), None, None, extraccion)
    sesion.perfil.etiquetas |= set(extraccion.etiquetas)
    return Resultado(mensaje=MENSAJE_TEXTO_FUERA_DE_LUGAR)


def marcar_riesgo(sesion: Sesion, nivel: NivelRiesgo, ctx: Contexto) -> Resultado:
    """Protocolo de riesgo para un `message` (§5.3, "Riesgo")."""
    if nivel == "explicito":
        if sesion.cola[:1] != [CONTINUAR]:
            _pausar(sesion)
        _actualizar_estado(sesion, ctx)
        return Resultado(aviso_riesgo=True)
    if nivel == "ambiguo" and not sesion.riesgo_preguntado:
        sesion.cola.insert(0, PRESION)
        sesion.riesgo_preguntado = True
    return Resultado()


def preparar_retorno(sesion: Sesion, ctx: Contexto) -> None:
    """Al retomar con código: si la familia todavía no respondió, siguen sus dilemas.

    Solo los que faltan: si la familia ya respondió alguno, no se repite (sus
    puntos se sumarían dos veces). Bug reportado por el frontend el 02-12.
    """
    rutas = ctx.banco.rutas
    familia_pendiente = sesion.modo == "familia_diferida" or sesion.familia == "despues"
    faltan = [q for q in rutas.dilemas_familia if q not in sesion.respondidas]
    if familia_pendiente and faltan and sesion.recomendaciones:
        sesion.cola = faltan
        _actualizar_estado(sesion, ctx)


# ---------- Interno ----------


def _procesar(
    sesion: Sesion,
    ctx: Contexto,
    codigos: Sequence[str],
    valor: Mapping[str, str] | None,
    career_id: str | None,
    extraccion: Extraccion | None = None,
) -> Resultado:
    rutas = ctx.banco.rutas
    pregunta = ctx.pregunta(sesion.cola[0])
    resultado = Resultado()

    # S6: la pregunta se queda, salvo "Listo, sigamos".
    if pregunta.tipo == "feedback":
        opcion = pregunta.opcion(codigos[0])
        assert opcion is not None
        accion = opcion.efectos.get("accion")
        if accion != "continuar":
            carrera = ctx.carrera(career_id)
            assert carrera is not None
            resultado.cambio = retroalimentacion.aplicar(
                opcion.codigo,
                accion,
                carrera,
                sesion,
                ctx.carreras,
                pesos_estudiante(sesion),
            )
            resultado.mensaje = resultado.cambio.mensaje
            _actualizar_estado(sesion, ctx)
            return resultado
        sesion.cola.pop(0)
        sesion.respondidas.append(pregunta.id)
        _armar_cierre(sesion, ctx)
        _actualizar_estado(sesion, ctx)
        return resultado

    sesion.cola.pop(0)
    sesion.respondidas.append(pregunta.id)
    candidatas_ruta = _aplicar(sesion, pregunta, codigos, valor, extraccion)

    # Protocolo de riesgo dentro del banco.
    efectos = [o.efectos for c in codigos if (o := pregunta.opcion(c))]
    if pregunta.id == PRESION:
        sesion.riesgo_preguntado = True
        if any(e.get("riesgo") == "explicito" for e in efectos):
            _pausar(sesion)
            resultado.aviso_riesgo = True
    if pregunta.id == CONTINUAR:
        sesion.cola = list(sesion.pausa or []) + sesion.cola
        sesion.pausa = None
        if any(e.get("riesgo_accion") == "pausar" for e in efectos):
            _emitir_codigo(sesion)
            resultado.mensaje = MENSAJE_PAUSA.format(codigo=sesion.codigo_retorno)

    if pregunta.id == "S2_dificultad":
        sesion.ruta = next(
            (r for r in rutas.prioridad if r in candidatas_ruta), rutas.por_defecto
        )
        sesion.cola += list(rutas.planes[sesion.ruta])
        _evaluar_reglas(sesion, ctx)
    elif pregunta.estado == "S3":
        _evaluar_reglas(sesion, ctx)

    if pregunta.id == rutas.compartir:
        if sesion.familia == "ahora":
            sesion.modo = "familia_vivo"
            sesion.cola = list(rutas.dilemas_familia) + sesion.cola
        elif sesion.familia == "despues":
            _emitir_codigo(sesion)
    if pregunta.id == rutas.cierre and sesion.cierre == "guardar_codigo":
        _emitir_codigo(sesion)

    if not sesion.cola:
        _seguir(sesion, pregunta, ctx, resultado)
    _actualizar_estado(sesion, ctx)
    if resultado.recomendo:
        sesion.estado_actual = "S5"
    return resultado


def _aplicar(
    sesion: Sesion,
    pregunta: Pregunta,
    codigos: Sequence[str],
    valor: Mapping[str, str] | None,
    extraccion: Extraccion | None,
) -> list[str]:
    """Aplica la respuesta al perfil y a la sesión. Devuelve las rutas candidatas."""
    perfil = sesion.perfil
    candidatas: list[str] = []
    efectos_lista = [o.efectos for c in codigos if (o := pregunta.opcion(c))]
    if extraccion is None and not codigos and valor is None:
        efectos_lista = [pregunta.efectos_si_salta]  # se saltó

    if pregunta.tipo == "texto_corto" and extraccion is not None:
        perfil.etiquetas |= set(extraccion.etiquetas)
        if extraccion.carrera_id:
            perfil.hipotesis_id = extraccion.carrera_id
            perfil.hipotesis_estado = None
    elif pregunta.tipo == "swipe":
        perfil.etiquetas |= set(codigos)
    elif pregunta.tipo == "escala_5" and codigos and pregunta.alimenta:
        sesion.medicion[pregunta.alimenta.removeprefix("medicion.")] = int(codigos[0])
    elif pregunta.tipo == "notas_cursos" and valor:
        for slug_curso, nota in valor.items():
            nombre = _nombre_curso(slug_curso, sesion, pregunta)
            if nota == "no_se":
                perfil.notas.pop(nombre, None)
            else:
                perfil.notas[nombre] = nota  # type: ignore[assignment]
    elif pregunta.tipo == "dilema" and codigos:
        familiar = pregunta.alimenta == "pesos_familia"
        if familiar:
            puntos = sesion.puntos_familia or puntos_iniciales(False)
        else:
            puntos = sesion.puntos or puntos_iniciales(
                "gusto_incierto" in sesion.banderas
            )
        nuevos = aplicar_dilema(
            puntos, pregunta.criterios["a"], pregunta.criterios["b"], codigos[0]
        )
        if familiar:
            sesion.puntos_familia = nuevos
        else:
            sesion.puntos = nuevos

    if pregunta.alimenta == "dificultades":
        perfil.dificultades |= set(codigos)
    elif pregunta.alimenta == "preocupaciones":
        perfil.preocupaciones |= set(codigos)

    insertar: list[str] = []
    for codigo, efectos in zip(codigos or [None], efectos_lista, strict=False):
        for clave, v in efectos.items():
            if clave == "ruta":
                candidatas.append(v)
            elif clave == "banderas":
                sesion.banderas |= set(v)
            elif clave == "insertar":
                insertar += [q for q in v if q not in insertar]
            elif clave == "modo":
                sesion.modo = v
            elif clave == "ambicion":
                perfil.ambicion = v
            elif clave == "hipotesis":
                perfil.hipotesis_estado = v
            elif clave == "familia":
                sesion.familia = v
            elif clave == "cierre":
                sesion.cierre = v
            elif clave == "etiquetas":
                perfil.etiquetas |= set(v)
            elif clave == "areas":
                perfil.areas |= set(v)
            elif clave == "presupuesto_soles":
                perfil.presupuesto_soles = v
                perfil.presupuesto_codigo = codigo
    if PRESION in insertar:
        sesion.riesgo_preguntado = True
    sesion.cola = insertar + [q for q in sesion.cola if q not in insertar]
    return candidatas


def _nombre_curso(slug_curso: str, sesion: Sesion, pregunta: Pregunta) -> str:
    opcion = pregunta.opcion(slug_curso)
    return opcion.etiqueta if opcion else slug_curso


def _evaluar_reglas(sesion: Sesion, ctx: Contexto) -> None:
    """`rutas.reglas`, en orden y una sola vez cada una."""
    perfil = sesion.perfil
    for indice, regla in enumerate(ctx.banco.rutas.reglas):
        if indice in sesion.reglas_aplicadas:
            continue
        pendiente_o_hecha = (
            regla.pregunta in sesion.cola or regla.pregunta in sesion.respondidas
        )
        carrera = ctx.carrera(perfil.hipotesis_id)
        if regla.condicion == "bandera_dinero":
            cumple = "dinero" in sesion.banderas
        elif regla.condicion == "directa_sin_hipotesis":
            cumple = sesion.ruta == "directa" and not perfil.hipotesis_id
        elif regla.condicion == "hay_hipotesis":
            cumple = carrera is not None and regla.pregunta not in sesion.respondidas
        elif regla.condicion == "contradiccion_notas":
            cumple = (
                carrera is not None
                and "S3_notas" in sesion.respondidas
                and any(perfil.notas.get(c) == "C" for c in carrera.cursos)
            )
        else:
            cumple = False
        if not cumple:
            continue

        if regla.accion == "mover_al_inicio":
            if regla.pregunta in sesion.cola:
                sesion.cola.remove(regla.pregunta)
                sesion.cola.insert(0, regla.pregunta)
        elif regla.accion == "insertar_al_inicio":
            if not pendiente_o_hecha:
                sesion.cola.insert(0, regla.pregunta)
        elif regla.accion == "insertar_despues_de":
            if regla.ancla not in sesion.respondidas:
                continue  # todavía no: se vuelve a evaluar luego
            if not pendiente_o_hecha:
                sesion.cola.insert(0, regla.pregunta)
        sesion.reglas_aplicadas.add(indice)


def _seguir(
    sesion: Sesion, ultima: Pregunta, ctx: Contexto, resultado: Resultado
) -> None:
    """La cola quedó vacía: decide la siguiente etapa."""
    rutas = ctx.banco.rutas
    etapa = sesion.estado_actual
    if ultima.id in rutas.dilemas_familia:
        _recomendar_familia(sesion, ctx)
        sesion.cola = [rutas.cierre]
    elif etapa == "S3":
        if sesion.ruta not in rutas.rutas_sin_dilemas and not dilemas_completos(
            sesion, ctx
        ):
            sesion.cola = list(rutas.dilemas)
        else:
            _recomendar(sesion, ctx, resultado)
    elif etapa == "S4":
        _recomendar(sesion, ctx, resultado)
    elif etapa == "S7":
        sesion.cola = [rutas.cierre]
    # S8: cualquier opción cierra; la cola queda vacía.


def _recomendar(sesion: Sesion, ctx: Contexto, resultado: Resultado) -> None:
    """S5: recomendaciones y la cola queda en [S6_feedback]."""
    pesos = pesos_estudiante(sesion)
    perfil = sesion.perfil
    eleccion = motor.seleccionar(
        ctx.carreras, perfil, pesos, sesion.excluidas, sesion.fijadas
    )
    sesion.recomendaciones = [c.id for c in eleccion]
    sesion.cola = [ctx.banco.rutas.feedback]
    resultado.mensaje = explicaciones.mensaje_recomendacion(
        ctx.banco.avisos.primer_paso if es_primer_paso(sesion, ctx) else None
    )
    resultado.recomendo = True


def completitud(sesion: Sesion, ctx: Contexto) -> int:
    return motor.completitud(sesion.perfil, dilemas_completos(sesion, ctx))


def es_primer_paso(sesion: Sesion, ctx: Contexto) -> bool:
    """§3.7 paso 6, con la G de la mejor opción por puntaje."""
    perfil = sesion.perfil
    ordenadas = motor.ordenar(
        motor.candidatas(ctx.carreras, perfil, sesion.excluidas),
        perfil,
        pesos_estudiante(sesion),
    )
    afinidad_mejor = (
        afinidad(ordenadas[0], perfil.etiquetas, perfil.areas) if ordenadas else 0.0
    )
    return motor.es_primer_paso(afinidad_mejor, sesion.ruta, completitud(sesion, ctx))


def recomendar_demo(sesion: Sesion, ctx: Contexto) -> Resultado:
    """Perfil de demo cargado: pesos iniciales (sin dilemas) y salto a S5 (plan §7.1)."""
    resultado = Resultado()
    sesion.puntos = None
    sesion.pausa = None
    _recomendar(sesion, ctx, resultado)
    sesion.estado_actual = "S5"
    return resultado


def _recomendar_familia(sesion: Sesion, ctx: Contexto) -> None:
    """Dilemas de familia listos: zona de acuerdo y nota comparativa."""
    pesos_e = pesos_estudiante(sesion)
    pesos_f = normalizar(sesion.puntos_familia or puntos_iniciales(False))
    eleccion = familia.zona_de_acuerdo(
        ctx.carreras, sesion.perfil, pesos_e, pesos_f, sesion.excluidas, sesion.fijadas
    )
    sesion.recomendaciones = [c.id for c in eleccion]
    sesion.nota_familia = familia.nota_comparativa(pesos_e, pesos_f)


def _armar_cierre(sesion: Sesion, ctx: Contexto) -> None:
    """S6 "Listo, sigamos": medición final y, según el modo, compartir o familia."""
    rutas = ctx.banco.rutas
    cola = list(rutas.medicion_final)
    if sesion.modo in (None, "solo"):
        cola.append(rutas.compartir)
    elif sesion.modo == "familia_vivo":
        cola += list(rutas.dilemas_familia)
    elif sesion.modo == "familia_diferida":
        _emitir_codigo(sesion)
    sesion.cola = cola


def _pausar(sesion: Sesion) -> None:
    sesion.pausa = list(sesion.cola)
    sesion.cola = [CONTINUAR]


def _emitir_codigo(sesion: Sesion) -> None:
    if sesion.codigo_retorno is None:
        sesion.codigo_retorno = nuevo_codigo()


def _actualizar_estado(sesion: Sesion, ctx: Contexto) -> None:
    """`estado` = prefijo de la pregunta actual; las `R_` mantienen el último."""
    if sesion.cola and not sesion.cola[0].startswith("R_"):
        sesion.estado_actual = ctx.pregunta(sesion.cola[0]).estado
