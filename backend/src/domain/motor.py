"""Puntaje, selección, primer paso y avisos (docs/logica-orientacion.md, §3.7).

Reglas fijas, sin IA.
"""

from __future__ import annotations

from collections.abc import Iterable, Mapping, Sequence

from domain.capacidad import capacidad
from domain.economia import estado_economico, presupuesto_usado
from domain.gustos import afinidad
from domain.modelos import Carrera, Criterio, Perfil
from domain.viabilidad import viabilidad

CANTIDAD_OPCIONES = 3
COMPLETITUD_MINIMA = 60  # por debajo, la recomendación es un primer paso
PREOCUPACIONES_DE_RESTRICCION = frozenset({"tiempo", "costo"})


def _redondear(valor: float) -> float:
    # Evita que un error de coma flotante rompa un empate real.
    return round(valor, 9)


def puntuar(carrera: Carrera, perfil: Perfil, pesos: Mapping[Criterio, float]) -> float:
    """Puntaje = peso_gusto × G + peso_capacidad × C + peso_viabilidad × V (de 0 a 1)."""
    g = afinidad(carrera, perfil.etiquetas, perfil.areas)
    c = capacidad(carrera, perfil.notas)
    v = viabilidad(carrera, presupuesto_usado(perfil), perfil.ambicion)
    return pesos["gusto"] * g + pesos["capacidad"] * c + pesos["viabilidad"] * v


def hay_restriccion(perfil: Perfil) -> bool:
    """P = 0, ambición "trabajar pronto" o preocupación por tiempo o costo."""
    return (
        presupuesto_usado(perfil) == 0
        or perfil.ambicion == "trabajar_pronto"
        or bool(perfil.preocupaciones & PREOCUPACIONES_DE_RESTRICCION)
    )


def hipotesis_confirmada(perfil: Perfil) -> str | None:
    return perfil.hipotesis_id if perfil.hipotesis_estado == "confirmada" else None


def candidatas(
    carreras: Iterable[Carrera], perfil: Perfil, excluidas: Iterable[str] = ()
) -> list[Carrera]:
    """Paso 1: sin las excluidas y sin las de "sin ruta pública".

    La carrera hipótesis confirmada no se quita por costo: entra con su aviso.
    """
    quitar = set(excluidas)
    presupuesto = presupuesto_usado(perfil)
    hipotesis = hipotesis_confirmada(perfil)
    return [
        carrera
        for carrera in carreras
        if carrera.id not in quitar
        and (
            carrera.id == hipotesis
            or estado_economico(carrera, presupuesto) != "sin_ruta_publica"
        )
    ]


def ordenar(
    carreras: Iterable[Carrera], perfil: Perfil, pesos: Mapping[Criterio, float]
) -> list[Carrera]:
    """Paso 2: por puntaje. Empates: mayor V, luego menor duración, luego id."""
    presupuesto = presupuesto_usado(perfil)

    def clave(carrera: Carrera) -> tuple[float, float, int, str]:
        v = viabilidad(carrera, presupuesto, perfil.ambicion)
        return (
            -_redondear(puntuar(carrera, perfil, pesos)),
            -_redondear(v),
            carrera.duracion_anios,
            carrera.id,
        )

    return sorted(carreras, key=clave)


def seleccionar(
    carreras: Iterable[Carrera],
    perfil: Perfil,
    pesos: Mapping[Criterio, float],
    excluidas: Iterable[str] = (),
    fijadas: Sequence[str] = (),
) -> list[Carrera]:
    """Pasos 1 a 4 de la selección.

    La hipótesis confirmada entra siempre y primero, con su aviso de costo
    (decidido el 29-11: se trata como una fijada). Si la excluyen en S6, sale.

    Devuelve hasta 3 carreras. Si las restricciones dejan menos de 3, devuelve
    las que haya: quien llama decide (por ejemplo, S6 deshace la restricción).
    """
    ordenadas = ordenar(candidatas(carreras, perfil, excluidas), perfil, pesos)
    return elegir(ordenadas, perfil, fijadas)


def elegir(
    ordenadas: Sequence[Carrera], perfil: Perfil, fijadas: Sequence[str] = ()
) -> list[Carrera]:
    """Pasos 3 y 4 sobre una lista ya ordenada (la usan el estudiante y la familia)."""
    por_id = {carrera.id: carrera for carrera in ordenadas}

    # Paso 3: la hipótesis confirmada y las fijadas con "Me interesa" entran primero.
    hipotesis = hipotesis_confirmada(perfil)
    protegidas = ([hipotesis] if hipotesis else []) + list(fijadas)
    primeras = [por_id[cid] for cid in dict.fromkeys(protegidas) if cid in por_id]
    primeras = primeras[:CANTIDAD_OPCIONES]
    ids_primeras = {carrera.id for carrera in primeras}
    eleccion = primeras + [c for c in ordenadas if c.id not in ids_primeras]
    eleccion = eleccion[:CANTIDAD_OPCIONES]

    # Paso 4: con restricción de tiempo o dinero, mezclar técnica y universitaria.
    if (
        len(eleccion) == CANTIDAD_OPCIONES
        and hay_restriccion(perfil)
        and len({carrera.tipo for carrera in eleccion}) == 1
        and eleccion[-1].id not in ids_primeras
    ):
        tipo = eleccion[0].tipo
        otra = next((c for c in ordenadas if c.tipo != tipo), None)
        if otra is not None:
            eleccion[-1] = otra
    return eleccion


def completitud(perfil: Perfil, dilemas_completos: bool) -> int:
    """Porcentaje de los 6 datos conocidos (gustos, notas, presupuesto, ambición,
    preocupación y dilemas). Gustos cuenta con ≥ 2 etiquetas o 1 área; notas, con
    ≥ 4 cursos con nota."""
    datos = (
        len(perfil.etiquetas) >= 2 or len(perfil.areas) >= 1,
        len(perfil.notas) >= 4,
        perfil.presupuesto_soles is not None,
        perfil.ambicion is not None,
        bool(perfil.preocupaciones),
        dilemas_completos,
    )
    return round(100 * sum(datos) / len(datos))


def es_primer_paso(afinidad_mejor: float, ruta: str | None, completitud: int) -> bool:
    """Paso 6: la mejor opción tiene G = 0, la ruta es corta o el perfil está
    completo en menos de 60 %.

    `afinidad_mejor` es la G de la mejor opción por puntaje (`ordenar(...)[0]`).
    """
    return afinidad_mejor == 0 or ruta == "corta" or completitud < COMPLETITUD_MINIMA


def necesita_aviso_sede(perfil: Perfil) -> bool:
    """Paso 7: le preocupa la ciudad (en la demo, si menciona mudarse o su ciudad)."""
    return "ciudad" in perfil.preocupaciones
