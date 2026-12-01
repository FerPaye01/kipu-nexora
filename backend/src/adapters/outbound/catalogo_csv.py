"""Catálogo desde los CSV oficiales (docs/plan-backend.md, §4.1, §4.2 y §6.2).

Lee los CSV al crearse y falla si falta una columna, si un número no es entero,
si `pension_min > pension_max`, si una duración no está en la tabla de §3.7 o si
un id se repite. Los CSV están en UTF-8 con BOM: se leen con `utf-8-sig`.
"""

from __future__ import annotations

import csv
import re
from collections import Counter
from collections.abc import Mapping
from pathlib import Path

import yaml

from domain import catalogo
from domain.modelos import (
    ORIGEN_AMPLIADO,
    ORIGEN_OFICIAL,
    Carrera,
    Nota,
    OrigenDato,
    PerfilDemo,
)
from domain.riesgo import ListasRiesgo
from domain.viabilidad import DURACIONES

COLUMNAS_CARRERAS = (
    "id",
    "nombre",
    "tipo",
    "area",
    "duracion_anios",
    "pension_mensual_min_soles_ref",
    "pension_mensual_max_soles_ref",
    "requisitos",
    "cursos_relacionados",
    "intereses_afines",
    "salidas_laborales",
)
COLUMNAS_PERFILES = (
    "id",
    "edad",
    "grado",
    "ciudad",
    "intereses",
    "fortalezas",
    "presupuesto_mensual_soles",
    "preferencia",
    "preocupacion",
)
NOTAS_VALIDAS: frozenset[str] = frozenset({"AD", "A", "B", "C"})


class CatalogoInvalido(ValueError):
    """Los datos de entrada tienen errores; la app no debe arrancar."""

    def __init__(self, archivo: Path, errores: list[str]) -> None:
        detalle = "\n".join(f"  - {error}" for error in errores)
        super().__init__(f"{archivo.name} tiene errores:\n{detalle}")
        self.errores = errores


def separar(celda: str) -> tuple[str, ...]:
    """Las listas dentro de una celda van separadas por `;`."""
    return tuple(parte.strip() for parte in celda.split(";") if parte.strip())


def _leer(ruta: Path, columnas: tuple[str, ...]) -> list[dict[str, str]]:
    with ruta.open(encoding="utf-8-sig", newline="") as archivo:
        lector = csv.DictReader(archivo)
        faltan = [c for c in columnas if c not in (lector.fieldnames or [])]
        if faltan:
            raise CatalogoInvalido(ruta, [f"faltan las columnas {', '.join(faltan)}"])
        return list(lector)


def _entero(fila: dict[str, str], columna: str, donde: str, errores: list[str]) -> int:
    valor = (fila.get(columna) or "").strip()
    if not re.fullmatch(r"\d+", valor):
        errores.append(
            f"{donde}: {columna} debe ser un entero sin signo (vino {valor!r})"
        )
        return 0
    return int(valor)


def _carreras(ruta: Path, origen: OrigenDato) -> tuple[list[Carrera], list[str]]:
    """Carreras del archivo y textos originales de sus etiquetas."""
    filas = _leer(ruta, COLUMNAS_CARRERAS)
    errores: list[str] = []
    carreras: list[Carrera] = []
    textos: list[str] = []
    for numero, fila in enumerate(filas, start=2):
        donde = f"fila {numero} ({fila['id'] or 'sin id'})"
        duracion = _entero(fila, "duracion_anios", donde, errores)
        minimo = _entero(fila, "pension_mensual_min_soles_ref", donde, errores)
        maximo = _entero(fila, "pension_mensual_max_soles_ref", donde, errores)
        if minimo > maximo:
            errores.append(
                f"{donde}: la pensión mínima ({minimo}) supera a la máxima ({maximo})"
            )
        if duracion and duracion not in DURACIONES:
            errores.append(
                f"{donde}: duración de {duracion} años sin ajuste definido "
                "(logica-orientacion §3.7 cubre 3, 5, 6 y 7)"
            )
        intereses = separar(fila["intereses_afines"])
        textos += intereses
        carreras.append(
            Carrera(
                id=fila["id"].strip(),
                nombre=fila["nombre"].strip(),
                tipo=fila["tipo"].strip(),
                area=fila["area"].strip(),
                duracion_anios=duracion,
                pension_min=minimo,
                pension_max=maximo,
                requisitos=separar(fila["requisitos"]),
                cursos=separar(fila["cursos_relacionados"]),
                etiquetas=tuple(dict.fromkeys(catalogo.slug(t) for t in intereses)),
                salidas_laborales=separar(fila["salidas_laborales"]),
                origen_dato=origen,
            )
        )
    if errores:
        raise CatalogoInvalido(ruta, errores)
    return carreras, textos


def _perfiles(ruta: Path, cursos: Mapping[str, str]) -> list[PerfilDemo]:
    columnas_notas = tuple(f"nota_{nombre}" for nombre in cursos.values())
    filas = _leer(ruta, COLUMNAS_PERFILES + columnas_notas)
    errores: list[str] = []
    perfiles: list[PerfilDemo] = []
    for numero, fila in enumerate(filas, start=2):
        donde = f"fila {numero} ({fila['id'] or 'sin id'})"
        notas: dict[str, Nota] = {}
        for nombre in cursos.values():
            nota = fila[f"nota_{nombre}"].strip()
            if nota in NOTAS_VALIDAS:
                notas[nombre] = nota  # type: ignore[assignment]
            else:
                errores.append(
                    f"{donde}: nota_{nombre} debe ser AD, A, B o C (vino {nota!r})"
                )
        perfiles.append(
            PerfilDemo(
                id=fila["id"].strip(),
                edad=_entero(fila, "edad", donde, errores),
                grado=fila["grado"].strip(),
                ciudad=fila["ciudad"].strip(),
                intereses=separar(fila["intereses"]),
                fortalezas=separar(fila["fortalezas"]),
                notas=notas,
                presupuesto_mensual_soles=_entero(
                    fila, "presupuesto_mensual_soles", donde, errores
                ),
                preferencia=fila["preferencia"].strip(),
                preocupacion=fila["preocupacion"].strip(),
            )
        )
    if errores:
        raise CatalogoInvalido(ruta, errores)
    return perfiles


class CatalogoCSV:
    """Implementa `CatalogoPort` con los CSV oficiales y, si existe, el ampliado."""

    def __init__(
        self,
        ruta_carreras: Path,
        ruta_perfiles: Path,
        ruta_ampliado: Path | None = None,
    ) -> None:
        carreras, textos = _carreras(ruta_carreras, ORIGEN_OFICIAL)
        if ruta_ampliado is not None and ruta_ampliado.exists():
            ampliadas, textos_ampliados = _carreras(ruta_ampliado, ORIGEN_AMPLIADO)
            carreras += ampliadas
            textos += textos_ampliados

        conteo = Counter(carrera.id for carrera in carreras)
        repetidos = sorted(cid for cid, veces in conteo.items() if veces > 1)
        if repetidos:
            raise CatalogoInvalido(
                ruta_carreras, [f"ids repetidos: {', '.join(repetidos)}"]
            )

        self._carreras = carreras
        self._vocabulario = catalogo.vocabulario(textos)
        self._cursos = catalogo.cursos(carreras)
        self._perfiles = _perfiles(ruta_perfiles, self._cursos)

    def carreras(self) -> list[Carrera]:
        return list(self._carreras)

    def perfiles_demo(self) -> list[PerfilDemo]:
        return list(self._perfiles)

    def vocabulario(self) -> dict[str, str]:
        return dict(self._vocabulario)

    def cursos(self) -> dict[str, str]:
        return dict(self._cursos)


def cargar_sinonimos(
    ruta: Path, vocabulario: Mapping[str, str]
) -> dict[str, tuple[str, ...]]:
    """Lee sinonimos-gustos.yaml (plan §4.4) y valida que cada etiqueta exista
    en el vocabulario. Las palabras se guardan normalizadas."""
    with ruta.open(encoding="utf-8") as archivo:
        datos = yaml.safe_load(archivo) or {}
    if not isinstance(datos, dict):
        raise CatalogoInvalido(ruta, ["debe ser un mapa palabra: [etiquetas]"])

    errores: list[str] = []
    sinonimos: dict[str, tuple[str, ...]] = {}
    for palabra, etiquetas in datos.items():
        if not isinstance(palabra, str) or not isinstance(etiquetas, list):
            errores.append(f"{palabra!r}: debe ser palabra: [etiquetas]")
            continue
        fuera = [e for e in etiquetas if e not in vocabulario]
        if fuera:
            errores.append(f"{palabra}: etiquetas fuera del vocabulario {fuera}")
        sinonimos[catalogo.normalizar(palabra).strip()] = tuple(etiquetas)
    if errores:
        raise CatalogoInvalido(ruta, errores)
    return sinonimos


def cargar_riesgo(ruta: Path) -> ListasRiesgo:
    """Lee riesgo-palabras.yaml (plan §4.5). Las frases se guardan normalizadas."""
    with ruta.open(encoding="utf-8") as archivo:
        datos = yaml.safe_load(archivo) or {}
    errores: list[str] = []
    listas: dict[str, tuple[str, ...]] = {}
    for nivel in ("explicito", "ambiguo"):
        frases = datos.get(nivel) if isinstance(datos, dict) else None
        if not isinstance(frases, list) or not all(
            isinstance(f, str) and f.strip() for f in frases
        ):
            errores.append(f"{nivel}: debe ser una lista de frases")
            continue
        listas[nivel] = tuple(" ".join(catalogo.normalizar(f).split()) for f in frases)
    if errores:
        raise CatalogoInvalido(ruta, errores)
    return ListasRiesgo(explicito=listas["explicito"], ambiguo=listas["ambiguo"])
