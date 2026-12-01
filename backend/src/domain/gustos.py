"""Afinidad de gustos G y extracción por reglas (docs/logica-orientacion.md, §3.2).

La extracción por reglas traduce texto a etiquetas del catálogo con la lista de
sinónimos, los slugs del vocabulario y los nombres de las carreras. Es el
extractor cuando LLM_PROVIDER=reglas y el respaldo cuando la IA falla.
"""

from __future__ import annotations

import re
from collections.abc import Iterable, Mapping, Sequence

from domain.catalogo import normalizar
from domain.modelos import Carrera, Extraccion
from domain.riesgo import ListasRiesgo, detectar

BONO_AREA = 0.25


def afinidad(carrera: Carrera, etiquetas: Iterable[str], areas: Iterable[str]) -> float:
    """G = etiquetas en común ÷ etiquetas de la carrera; +0,25 si es de un área elegida (tope 1)."""
    comunes = len(set(carrera.etiquetas) & set(etiquetas))
    g = comunes / len(carrera.etiquetas) if carrera.etiquetas else 0.0
    if carrera.area in set(areas):
        g = min(1.0, g + BONO_AREA)
    return g


def etiquetas_en_comun(carrera: Carrera, etiquetas: Iterable[str]) -> list[str]:
    """Etiquetas de la carrera que también tiene el estudiante, en el orden del catálogo."""
    del_estudiante = set(etiquetas)
    return [etiqueta for etiqueta in carrera.etiquetas if etiqueta in del_estudiante]


def _plano(texto: str) -> str:
    """Texto normalizado con las palabras separadas por un solo espacio."""
    return " ".join(re.findall(r"[a-z0-9]+", normalizar(texto)))


def _coincidencias(frase: str, plano: str) -> list[tuple[int, int]]:
    """Dónde aparece la frase como inicio de palabra (así "arte" encuentra "artes")."""
    if not frase:
        return []
    patron = re.compile(r"(?<![a-z0-9])" + re.escape(frase))
    return [(m.start(), m.end()) for m in patron.finditer(plano)]


def _primera_libre(
    tramos: list[tuple[int, int]], todos: list[tuple[int, int]]
) -> int | None:
    """Primera aparición que no queda dentro de una coincidencia más larga.

    Así "redes sociales" da `redes_sociales` y no también `redes`.
    """
    for inicio, fin in tramos:
        tapada = any(
            otro_inicio <= inicio
            and otro_fin >= fin
            and otro_fin - otro_inicio > fin - inicio
            for otro_inicio, otro_fin in todos
        )
        if not tapada:
            return inicio
    return None


def extraer_por_reglas(
    texto: str,
    sinonimos: Mapping[str, Sequence[str]],
    vocabulario: Iterable[str],
    carreras: Iterable[Carrera],
    listas_riesgo: ListasRiesgo | None = None,
) -> Extraccion:
    """Etiquetas y carrera mencionada en el texto, sin IA.

    - Etiquetas: palabras de la lista de sinónimos y slugs del vocabulario
      (`ayudar_a_personas` se busca como "ayudar a personas"), en orden de aparición.
    - Carrera: la primera que se nombra (logica-orientacion §4: la 1.ª carrera
      mencionada es la hipótesis). Si dos nombres empiezan en el mismo lugar,
      gana el más largo ("enfermería técnica" antes que "enfermería").
    - Riesgo: con las palabras de riesgo-palabras.yaml (plan §4.5), si se pasan.
    """
    plano = _plano(texto)
    slugs = list(dict.fromkeys(vocabulario))
    permitidas = set(slugs)

    frases: list[tuple[str, Sequence[str]]] = [
        (_plano(palabra), etiquetas) for palabra, etiquetas in sinonimos.items()
    ]
    frases += [(etiqueta.replace("_", " "), (etiqueta,)) for etiqueta in slugs]
    tramos = [(_coincidencias(frase, plano), etiquetas) for frase, etiquetas in frases]
    todos = [tramo for encontrados, _ in tramos for tramo in encontrados]

    posicion: dict[str, int] = {}
    for encontrados, etiquetas in tramos:
        inicio = _primera_libre(encontrados, todos)
        if inicio is None:
            continue
        for etiqueta in etiquetas:
            if etiqueta in permitidas and inicio < posicion.get(
                etiqueta, len(plano) + 1
            ):
                posicion[etiqueta] = inicio
    etiquetas = tuple(
        sorted(posicion, key=lambda etiqueta: (posicion[etiqueta], etiqueta))
    )

    nombres = [(carrera.id, _plano(carrera.nombre)) for carrera in carreras]
    tramos_carrera = [(cid, _coincidencias(nombre, plano)) for cid, nombre in nombres]
    todos_carrera = [
        tramo for _, encontrados in tramos_carrera for tramo in encontrados
    ]
    mejor: tuple[tuple[int, int], str] | None = None
    for cid, encontrados in tramos_carrera:
        inicio = _primera_libre(encontrados, todos_carrera)
        if inicio is None:
            continue
        largo = max(fin - ini for ini, fin in encontrados if ini == inicio)
        clave = (inicio, -largo)
        if mejor is None or clave < mejor[0]:
            mejor = (clave, cid)

    riesgo = detectar(texto, listas_riesgo) if listas_riesgo else "ninguno"
    return Extraccion(
        etiquetas=etiquetas, carrera_id=mejor[1] if mejor else None, riesgo=riesgo
    )
