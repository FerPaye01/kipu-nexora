"""Casos de uso: turno, retomar y perfiles (docs/plan-backend.md, §7).

Depende solo del dominio y de los puertos. Un candado por sesión: los turnos de
un mismo estudiante se atienden de a uno y los de estudiantes distintos van en
paralelo.
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass, field, replace
from datetime import UTC, datetime
from uuid import UUID

from application.errores import CodigoNoEncontrado, SesionNoEncontrada, TurnoVacio
from domain import flujo
from domain.codigos import nuevo_codigo
from domain.demo import perfil_desde_datos
from domain.flujo import Contexto, PreguntaDesfasada
from domain.modelos import (
    Carrera,
    EventoAnonimo,
    Extraccion,
    Latencia,
    Nota,
    PerfilDemo,
    Pregunta,
    Respuesta,
    Sesion,
)
from domain.privacidad import enmascarar
from domain.puertos import (
    AgenteIAPort,
    ConflictoDeVersion,
    RegistroEventosPort,
    SesionesPort,
)
from domain.riesgo import ListasRiesgo, detectar, mayor

# Aprobado el 01-12: en un turno normal, Nexi repite la pregunta.
MENSAJE_CIERRE = "Listo. Tus opciones quedan aquí para que las revises cuando quieras."


def ahora_utc() -> datetime:
    return datetime.now(UTC)


@dataclass(frozen=True)
class DatosPerfilDemo:
    """`current_profile` del contrato (sin `id` ni `ciudad`)."""

    intereses: tuple[str, ...] = ()
    notas: Mapping[str, Nota] = field(default_factory=dict)
    presupuesto_mensual_soles: int | None = None
    preferencia: str = ""
    preocupacion: str = ""
    edad: int | None = None
    grado: str | None = None


@dataclass
class ResultadoTurno:
    sesion: Sesion
    pregunta: Pregunta | None
    agent_message: str
    aviso_riesgo: bool
    recomendaciones: list[Carrera]
    primer_paso: bool
    completitud: int


def _latencia(desde: datetime | None, hasta: datetime) -> Latencia | None:
    if desde is None:
        return None
    segundos = (hasta - desde).total_seconds()
    if segundos < 5:
        return "<5s"
    if segundos < 15:
        return "5-15s"
    if segundos <= 60:
        return "15-60s"
    return ">60s"


class ServicioOrientacion:
    def __init__(
        self,
        ctx: Contexto,
        perfiles_demo: Sequence[PerfilDemo],
        sesiones: SesionesPort,
        eventos: RegistroEventosPort,
        ia: AgenteIAPort,
        listas_riesgo: ListasRiesgo,
        codigo_dias: int,
        reloj: Callable[[], datetime] = ahora_utc,
    ) -> None:
        self._ctx = ctx
        self._perfiles = list(perfiles_demo)
        self._sesiones = sesiones
        self._eventos = eventos
        self._listas_riesgo = listas_riesgo
        self._codigo_dias = codigo_dias
        self._ia = ia
        self._reloj = reloj
        self._candados: dict[UUID, asyncio.Lock] = {}

    def perfiles(self) -> list[PerfilDemo]:
        return list(self._perfiles)

    @property
    def sesiones(self) -> SesionesPort:
        return self._sesiones

    async def _extraer(self, texto: str) -> Extraccion:
        """Enmascara antes de la IA y combina su riesgo con el de las palabras."""
        enmascarado = enmascarar(texto)
        extraccion = await self._ia.extraer(enmascarado)
        riesgo = mayor(extraccion.riesgo, detectar(enmascarado, self._listas_riesgo))
        return replace(extraccion, riesgo=riesgo)

    async def _reformular(self, pregunta: Pregunta | None) -> Pregunta | None:
        """Solo el texto de la pregunta; nunca las opciones ni el protocolo de riesgo.

        Tampoco (02-12) S0, con el aviso de privacidad, ni las preguntas de texto
        libre, que llevan advertencias como "No pongas tu nombre".
        """
        if (
            pregunta is None
            or pregunta.id.startswith("R_")
            or pregunta.estado == "S0"
            or pregunta.permite_texto
        ):
            return pregunta
        return replace(pregunta, texto=await self._ia.reformular(pregunta.texto))

    def _candado(self, sid: UUID) -> asyncio.Lock:
        return self._candados.setdefault(sid, asyncio.Lock())

    # ---------- turno ----------

    async def turno(
        self,
        session_id: UUID | None = None,
        modo: str | None = None,
        respuesta: Respuesta | None = None,
        message: str | None = None,
        perfil_demo: DatosPerfilDemo | None = None,
    ) -> ResultadoTurno:
        hay_entrada = (
            respuesta is not None or message is not None or perfil_demo is not None
        )
        sid = session_id
        if sid is not None and await self._sesiones.obtener(sid) is None:
            if respuesta is not None or not hay_entrada:
                raise SesionNoEncontrada()
            sid = None  # compatibilidad v0.1: un id desconocido con message crea sesión
            crear_con = session_id
        else:
            crear_con = None

        if sid is None:
            sesion = flujo.nueva_sesion(self._ctx, modo)
            if crear_con is not None:
                sesion.id = crear_con
            async with self._candado(sesion.id):
                return await self._procesar(sesion, 0, respuesta, message, perfil_demo)

        if not hay_entrada:
            raise TurnoVacio()
        async with self._candado(sid):
            sesion = await self._sesiones.obtener(sid)
            if sesion is None:
                raise SesionNoEncontrada()
            try:
                return await self._procesar(
                    sesion, sesion.version, respuesta, message, perfil_demo
                )
            except PreguntaDesfasada as error:
                error.session_id = sid  # el 409 trae el turno vigente
                raise

    async def vigente(self, sid: UUID) -> ResultadoTurno | None:
        """El turno actual de una sesión, sin cambiar nada (para el 409).

        Usa el texto base de la pregunta: no llama a la IA en el camino de error.
        """
        sesion = await self._sesiones.obtener(sid)
        if sesion is None:
            return None
        pregunta = flujo.pregunta_actual(sesion, self._ctx)
        mensaje = pregunta.texto if pregunta else MENSAJE_CIERRE
        return self._resultado(sesion, pregunta, mensaje, False)

    async def _procesar(
        self,
        sesion: Sesion,
        version: int,
        respuesta: Respuesta | None,
        message: str | None,
        perfil_demo: DatosPerfilDemo | None,
    ) -> ResultadoTurno:
        ctx = self._ctx
        ahora = self._reloj()
        mensajes: list[str] = []
        eventos: list[EventoAnonimo] = []
        aviso = False
        recos_antes = list(sesion.recomendaciones)
        codigo_antes = sesion.codigo_retorno

        def evento(tipo, pregunta_id, estado, codigos=(), num=None):
            eventos.append(
                EventoAnonimo(
                    session_id=sesion.id,
                    momento=ahora.replace(second=0, microsecond=0),
                    version_banco=ctx.banco.version,
                    estado=estado,
                    pregunta_id=pregunta_id,
                    tipo=tipo,
                    codigos=tuple(codigos),
                    latencia=_latencia(sesion.pregunta_enviada_en, ahora),
                    ruta=sesion.ruta,
                    num_etiquetas=num,
                )
            )

        # 3. message: se usa y se descarta (nunca se guarda).
        if message is not None and sesion.cola:
            extraccion = await self._extraer(message)
            if extraccion.riesgo == "explicito":
                aviso = flujo.marcar_riesgo(sesion, "explicito", ctx).aviso_riesgo
            else:
                pendiente, estado = sesion.cola[0], sesion.estado_actual
                resultado = flujo.responder_texto(sesion, extraccion, ctx)
                if resultado.mensaje:
                    mensajes.append(resultado.mensaje)
                if extraccion.riesgo == "ambiguo":
                    flujo.marcar_riesgo(sesion, "ambiguo", ctx)
                elif not pendiente.startswith("R_"):
                    evento("texto", pendiente, estado, num=len(extraccion.etiquetas))
                message = None

        # 4. respuesta
        if respuesta is not None and not aviso:
            estado = sesion.estado_actual
            pregunta = ctx.pregunta(sesion.cola[0]) if sesion.cola else None
            resultado = flujo.responder(sesion, respuesta, ctx)
            aviso = aviso or resultado.aviso_riesgo
            if resultado.mensaje:
                mensajes.append(resultado.mensaje)
            if pregunta is not None and not pregunta.id.startswith("R_"):
                if pregunta.tipo == "feedback":
                    codigos = [
                        *respuesta.codigos,
                        *([respuesta.career_id] if respuesta.career_id else []),
                    ]
                    evento("feedback", pregunta.id, estado, codigos)
                elif respuesta.valor:
                    codigos = [
                        f"{curso}={nota}"
                        for curso, nota in sorted(respuesta.valor.items())
                    ]
                    evento("respuesta", pregunta.id, estado, codigos)
                elif not respuesta.codigos:
                    evento("salto", pregunta.id, estado)
                else:
                    evento("respuesta", pregunta.id, estado, respuesta.codigos)

        # 5. current_profile (demo): salta a S5.
        if perfil_demo is not None and not aviso:
            texto = "; ".join(perfil_demo.intereses)
            etiquetas = (await self._extraer(texto)).etiquetas if texto else ()
            sesion.perfil = perfil_desde_datos(
                etiquetas,
                perfil_demo.notas,
                perfil_demo.presupuesto_mensual_soles,
                perfil_demo.preferencia,
                perfil_demo.preocupacion,
                perfil_demo.edad,
                perfil_demo.grado,
            )
            pendiente = sesion.cola[0] if sesion.cola else "S5"
            evento("perfil_demo", pendiente, sesion.estado_actual)
            resultado = flujo.recomendar_demo(sesion, ctx)
            if resultado.mensaje:
                mensajes.append(resultado.mensaje)

        if sesion.recomendaciones != recos_antes and len(sesion.recomendaciones) >= 3:
            evento(
                "recomendacion", ctx.banco.rutas.feedback, "S5", sesion.recomendaciones
            )

        # Código de retorno nuevo: que no choque con otra sesión.
        if sesion.codigo_retorno and sesion.codigo_retorno != codigo_antes:
            while (
                otra := await self._sesiones.obtener_por_codigo(sesion.codigo_retorno)
            ) and (otra.id != sesion.id):
                viejo, sesion.codigo_retorno = sesion.codigo_retorno, nuevo_codigo()
                mensajes = [m.replace(viejo, sesion.codigo_retorno) for m in mensajes]

        # 6. Siguiente pregunta (reformulada si corresponde) y mensaje de Nexi.
        pregunta = await self._reformular(flujo.pregunta_actual(sesion, ctx))
        if not mensajes:
            mensajes.append(pregunta.texto if pregunta else MENSAJE_CIERRE)
        if (
            sesion.codigo_retorno
            and sesion.codigo_retorno != codigo_antes
            and not any(sesion.codigo_retorno in m for m in mensajes)
        ):
            mensajes.append(
                ctx.banco.avisos.codigo_retorno.format(
                    codigo=sesion.codigo_retorno, dias=self._codigo_dias
                )
            )
        sesion.pregunta_enviada_en = ahora if pregunta else None

        # 8. Guardar (control de concurrencia). 7. Registrar eventos.
        try:
            await self._sesiones.guardar(sesion, version)
        except ConflictoDeVersion:
            vigente = await self._sesiones.obtener(sesion.id)
            raise PreguntaDesfasada(
                vigente.cola[0] if vigente and vigente.cola else None
            ) from None
        if not aviso:
            for e in eventos:
                await self._eventos.registrar(e)

        return self._resultado(sesion, pregunta, " ".join(mensajes), aviso)

    def _resultado(
        self, sesion: Sesion, pregunta: Pregunta | None, mensaje: str, aviso: bool
    ) -> ResultadoTurno:
        ctx = self._ctx
        listo = flujo.status(sesion) == "ready"
        recomendaciones = (
            [ctx.carrera(cid) for cid in sesion.recomendaciones] if listo else []
        )
        return ResultadoTurno(
            sesion=sesion,
            pregunta=pregunta,
            agent_message=mensaje,
            aviso_riesgo=aviso,
            recomendaciones=[c for c in recomendaciones if c is not None],
            primer_paso=listo and flujo.es_primer_paso(sesion, ctx),
            completitud=flujo.completitud(sesion, ctx),
        )

    # ---------- retomar ----------

    async def retomar(self, codigo: str) -> ResultadoTurno:
        encontrada = await self._sesiones.obtener_por_codigo(codigo)
        if encontrada is None:
            raise CodigoNoEncontrado()
        async with self._candado(encontrada.id):
            sesion = await self._sesiones.obtener(encontrada.id)
            if sesion is None:
                raise CodigoNoEncontrado()
            version = sesion.version
            flujo.preparar_retorno(sesion, self._ctx)
            pregunta = await self._reformular(flujo.pregunta_actual(sesion, self._ctx))
            sesion.pregunta_enviada_en = self._reloj() if pregunta else None
            try:
                await self._sesiones.guardar(sesion, version)
            except ConflictoDeVersion:
                raise PreguntaDesfasada(
                    sesion.cola[0] if sesion.cola else None
                ) from None
        mensaje = pregunta.texto if pregunta else MENSAJE_CIERRE
        return self._resultado(sesion, pregunta, mensaje, False)
