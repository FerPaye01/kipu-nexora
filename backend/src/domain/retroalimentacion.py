"""Acciones de S6 (docs/logica-orientacion.md, §4.2).

Cada motivo cambia una restricción, no un peso, y se explica el cambio. Si una
restricción deja menos de 3 opciones, se deshace y se explica por qué. Los
textos se aprobaron el 01-12 (ver docs/propuestas-implementadas.md).
"""

from __future__ import annotations

from collections.abc import Iterable, Mapping
from dataclasses import dataclass

from domain.economia import estado_economico, presupuesto_usado
from domain.explicaciones import unir
from domain.modelos import Carrera, Criterio, Sesion
from domain.motor import CANTIDAD_OPCIONES, seleccionar

MOTIVO_EXCLUIR = {"muy_dificil": "se ve muy difícil", "no_me_veo": "no te ves ahí"}
RAZON_POR_ESTADO = {
    "publica_o_beca": "que tiene opción pública o con beca",
    "privada_alcanzable": "que entra en tu presupuesto estimado",
}
RAZON_GENERAL = "que también encaja con lo que me contaste"


@dataclass(frozen=True, slots=True)
class CambioExplicado:
    mensaje: str
    recomendaciones: tuple[str, ...]
    deshecho: bool = False


def _entran(nuevas: list[Carrera], razon: str) -> str:
    if not nuevas:
        return ""
    if len(nuevas) == 1:
        return f"Entra {nuevas[0].nombre}, {razon}."
    return f"Entran {unir([c.nombre for c in nuevas])}."


def aplicar(
    codigo: str,
    accion: str,
    carrera: Carrera,
    sesion: Sesion,
    carreras: Iterable[Carrera],
    pesos: Mapping[Criterio, float],
) -> CambioExplicado:
    """Aplica el motivo `codigo` (acción `accion` del banco) sobre `carrera` y
    actualiza `sesion` (excluidas, fijadas, banderas y recomendaciones)."""
    todas = list(carreras)
    actuales = tuple(sesion.recomendaciones)

    if accion == "fijar":
        if carrera.id not in sesion.fijadas:
            sesion.fijadas.append(carrera.id)
        eleccion = seleccionar(
            todas, sesion.perfil, pesos, sesion.excluidas, sesion.fijadas
        )
        sesion.recomendaciones = [c.id for c in eleccion]
        return CambioExplicado(
            f"Listo, {carrera.nombre} queda fija entre tus opciones.",
            tuple(sesion.recomendaciones),
        )
    if accion == "marcar_familia":
        sesion.banderas.add("conflicto_familiar")
        return CambioExplicado(
            "Lo tengo en cuenta: al final te propongo verlo con tu familia.", actuales
        )
    if accion == "mas_info":
        return CambioExplicado(
            f"{carrera.nombre} dura {carrera.duracion_anios} años. "
            f"Requisitos: {'; '.join(carrera.requisitos)}. "
            f"Salidas laborales: {'; '.join(carrera.salidas_laborales)}.",
            actuales,
        )

    if accion == "excluir_sin_opcion_publica":
        quitar = {carrera.id} | {c.id for c in todas if c.pension_min > 0}
    elif accion == "excluir_igual_o_mas_largas":
        quitar = {c.id for c in todas if c.duracion_anios >= carrera.duracion_anios}
    elif accion == "excluir":
        quitar = {carrera.id}
    else:
        raise ValueError(f"Acción de retroalimentación desconocida: {accion!r}")

    excluidas = sesion.excluidas | quitar
    fijadas = [cid for cid in sesion.fijadas if cid not in quitar]
    eleccion = seleccionar(todas, sesion.perfil, pesos, excluidas, fijadas)
    if len(eleccion) < CANTIDAD_OPCIONES:
        return CambioExplicado(
            f"No quité {carrera.nombre}: quedarían menos de 3 opciones para comparar.",
            actuales,
            deshecho=True,
        )

    sesion.excluidas, sesion.fijadas = excluidas, fijadas
    sesion.recomendaciones = [c.id for c in eleccion]
    nuevas = [c for c in eleccion if c.id not in actuales]

    if accion == "excluir_sin_opcion_publica":
        estado = (
            estado_economico(nuevas[0], presupuesto_usado(sesion.perfil))
            if nuevas
            else ""
        )
        mensaje = (
            f"Quité {carrera.nombre} y las que no tienen opción pública porque dijiste "
            f"que es muy cara. {_entran(nuevas, RAZON_POR_ESTADO.get(estado, RAZON_GENERAL))}"
        )
    elif accion == "excluir_igual_o_mas_largas":
        razon = f"que dura {nuevas[0].duracion_anios} años" if nuevas else ""
        mensaje = (
            f"Quité las de {carrera.duracion_anios} años o más porque dijiste que "
            f"{carrera.nombre} es muy larga. {_entran(nuevas, razon)}"
        )
    else:
        motivo = MOTIVO_EXCLUIR.get(codigo, "no te convence")
        mensaje = (
            f"Quité {carrera.nombre} porque dijiste que {motivo}. "
            f"{_entran(nuevas, RAZON_GENERAL)}"
        )
    return CambioExplicado(mensaje.strip(), tuple(sesion.recomendaciones))
