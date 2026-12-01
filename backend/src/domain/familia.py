"""Zona de acuerdo y nota comparativa (docs/plan-backend.md, §5.4)."""

from __future__ import annotations

from collections.abc import Iterable, Mapping, Sequence

from domain.economia import presupuesto_usado
from domain.explicaciones import unir
from domain.modelos import Carrera, Criterio, Perfil
from domain.motor import candidatas, elegir, ordenar, puntuar
from domain.pesos import CRITERIOS
from domain.viabilidad import viabilidad

TOP_ZONA = 8
UMBRAL_DIFERENCIA = 0.15
NOMBRE_CRITERIO: dict[Criterio, str] = {
    "gusto": "que le guste",
    "capacidad": "que se le dé fácil",
    "viabilidad": "el costo y el tiempo",
}
CIERRE_NOTA = "Estas 3 opciones quedan bien para ambos."


def zona_de_acuerdo(
    carreras: Iterable[Carrera],
    perfil: Perfil,
    pesos_estudiante: Mapping[Criterio, float],
    pesos_familia: Mapping[Criterio, float],
    excluidas: Iterable[str] = (),
    fijadas: Sequence[str] = (),
) -> list[Carrera]:
    """Carreras en el top 8 de ambos, ordenadas por (S_e + S_f) ÷ 2, con los pasos
    3–4 de la selección. Si son menos de 3, se completa con el mejor promedio."""
    lista = candidatas(carreras, perfil, excluidas)
    top_e = {c.id for c in ordenar(lista, perfil, pesos_estudiante)[:TOP_ZONA]}
    top_f = {c.id for c in ordenar(lista, perfil, pesos_familia)[:TOP_ZONA]}
    presupuesto = presupuesto_usado(perfil)

    def clave(carrera: Carrera) -> tuple[float, float, int, str]:
        promedio = (
            puntuar(carrera, perfil, pesos_estudiante)
            + puntuar(carrera, perfil, pesos_familia)
        ) / 2
        v = viabilidad(carrera, presupuesto, perfil.ambicion)
        return (-round(promedio, 9), -round(v, 9), carrera.duracion_anios, carrera.id)

    por_promedio = sorted(lista, key=clave)
    zona = [c for c in por_promedio if c.id in top_e and c.id in top_f]
    resto = [c for c in por_promedio if c.id not in top_e or c.id not in top_f]
    return elegir(zona + resto, perfil, fijadas)


def nota_comparativa(
    pesos_estudiante: Mapping[Criterio, float], pesos_familia: Mapping[Criterio, float]
) -> str:
    """Criterios con diferencia ≥ 0,15 se nombran como diferencias; el resto, como
    coincidencias."""
    coinciden: list[str] = []
    mas_estudiante: list[str] = []
    mas_familia: list[str] = []
    for criterio in CRITERIOS:
        diferencia = round(pesos_estudiante[criterio] - pesos_familia[criterio], 9)
        nombre = NOMBRE_CRITERIO[criterio]
        if diferencia >= UMBRAL_DIFERENCIA:
            mas_estudiante.append(nombre)
        elif -diferencia >= UMBRAL_DIFERENCIA:
            mas_familia.append(nombre)
        else:
            coinciden.append(nombre)

    partes: list[str] = []
    if coinciden:
        partes.append(f"Coinciden en {unir(coinciden)}.")
    if mas_estudiante and mas_familia:
        partes.append(
            f"Para el estudiante pesa más {unir(mas_estudiante)}; "
            f"para la familia, {unir(mas_familia)}."
        )
    elif mas_estudiante:
        partes.append(f"Para el estudiante pesa más {unir(mas_estudiante)}.")
    elif mas_familia:
        partes.append(f"Para la familia pesa más {unir(mas_familia)}.")
    partes.append(CIERRE_NOTA)
    return " ".join(partes)
