"""Banco de preguntas desde banco-preguntas.yaml (docs/plan-backend.md, §6.3).

Lo carga y lo valida contra el catálogo al arrancar. Si algo falla, la app no
arranca y el mensaje dice qué pregunta está mal. `scripts/validar_banco.py` usa
esta misma validación.
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any

import yaml

from domain.catalogo import areas as areas_de
from domain.modelos import (
    RUTAS,
    TIPOS_PREGUNTA,
    Avisos,
    Banco,
    LineaAyuda,
    Opcion,
    Pregunta,
    Regla,
    Rutas,
)
from domain.puertos import CatalogoPort

EFECTOS = frozenset(
    {
        "ruta",
        "banderas",
        "insertar",
        "modo",
        "hipotesis",
        "etiquetas",
        "areas",
        "ambicion",
        "presupuesto_soles",
        "accion",
        "familia",
        "cierre",
        "riesgo",
        "riesgo_accion",
    }
)
CRITERIOS = frozenset({"gusto", "capacidad", "viabilidad"})
CONDICIONES = frozenset(
    {"bandera_dinero", "directa_sin_hipotesis", "hay_hipotesis", "contradiccion_notas"}
)
ACCIONES_RUTA = frozenset(
    {"mover_al_inicio", "insertar_al_inicio", "insertar_despues_de"}
)
ID_PREGUNTA = re.compile(r"(S[0-8]|R)_[a-z0-9_]+")
CODIGO = re.compile(r"[a-z0-9_]{1,40}")


class BancoInvalido(ValueError):
    """El banco tiene errores; la app no debe arrancar."""

    def __init__(self, errores: list[str]) -> None:
        detalle = "\n".join(f"  - {error}" for error in errores)
        super().__init__(f"banco-preguntas.yaml tiene errores:\n{detalle}")
        self.errores = errores


def _validar_pregunta(
    p: dict[str, Any], ids: set[str], catalogo: CatalogoPort, errores: list[str]
) -> None:
    vocabulario = catalogo.vocabulario()
    areas = areas_de(catalogo.carreras())
    cursos = catalogo.cursos()
    pid = str(p.get("id"))

    if not ID_PREGUNTA.fullmatch(pid):
        errores.append(f"{pid}: id inválido")
    if p.get("estado") != pid.split("_")[0]:
        errores.append(f"{pid}: el estado no coincide con el prefijo del id")
    tipo = p.get("tipo")
    if tipo not in TIPOS_PREGUNTA:
        errores.append(f"{pid}: tipo desconocido {tipo}")
    texto = p.get("texto") or ""
    if not texto or len(texto) > 300:
        errores.append(f"{pid}: el texto debe tener entre 1 y 300 caracteres")
    if len(p.get("ayuda") or "") > 160:
        errores.append(f"{pid}: ayuda de más de 160 caracteres")
    marcadores = set(re.findall(r"\{(\w+)\}", texto))
    if marcadores != set(p.get("marcadores") or []):
        errores.append(
            f"{pid}: marcadores del texto {sorted(marcadores)} no coinciden con los declarados"
        )

    opciones = p.get("opciones") or []
    codigos = [o.get("codigo") for o in opciones]
    if any(not isinstance(c, str) for c in codigos):
        errores.append(f"{pid}: hay códigos que no son texto (ponlos entre comillas)")
    if len(codigos) != len(set(map(str, codigos))):
        errores.append(f"{pid}: códigos de opción repetidos")

    def revisar_efectos(donde: str, efectos: dict[str, Any]) -> None:
        for clave, valor in efectos.items():
            if clave not in EFECTOS:
                errores.append(f"{donde}: efecto desconocido {clave}")
            elif clave == "ruta" and valor not in RUTAS:
                errores.append(f"{donde}: ruta desconocida {valor}")
            elif clave == "etiquetas":
                errores.extend(
                    [
                        f"{donde}: etiqueta fuera del catálogo {t}"
                        for t in valor
                        if t not in vocabulario
                    ]
                )
            elif clave == "areas":
                errores.extend(
                    [
                        f"{donde}: área fuera del catálogo {a}"
                        for a in valor
                        if a not in areas
                    ]
                )
            elif clave == "insertar":
                errores.extend(
                    [
                        f"{donde}: inserta {q}, que no existe"
                        for q in valor
                        if q not in ids
                    ]
                )

    for o in opciones:
        cod = str(o.get("codigo"))
        if not CODIGO.fullmatch(cod):
            errores.append(f"{pid}: código inválido {cod}")
        if not o.get("etiqueta") or len(o["etiqueta"]) > 80:
            errores.append(
                f"{pid}/{cod}: la etiqueta debe tener entre 1 y 80 caracteres"
            )
        if len(o.get("descripcion") or "") > 160:
            errores.append(f"{pid}/{cod}: descripción de más de 160 caracteres")
        if not isinstance(o.get("requiere_carrera", True), bool):
            errores.append(f"{pid}/{cod}: requiere_carrera debe ser true o false")
        revisar_efectos(f"{pid}/{cod}", o.get("efectos") or {})
    revisar_efectos(f"{pid} (si salta)", p.get("efectos_si_salta") or {})

    minimo, maximo = p.get("min_selecciones", 1), p.get("max_selecciones", 1)
    if minimo > maximo:
        errores.append(f"{pid}: min_selecciones mayor que max_selecciones")
    if tipo in ("opcion_multiple", "swipe") and maximo > len(opciones):
        errores.append(f"{pid}: max_selecciones mayor que el número de opciones")
    if tipo == "escala_5" and codigos != ["1", "2", "3", "4", "5"]:
        errores.append(f"{pid}: una escala_5 debe tener los códigos 1 a 5")
    if tipo == "dilema":
        crit = p.get("criterios") or {}
        if (
            codigos != ["a", "b", "igual"]
            or set(crit) != {"a", "b"}
            or not set(crit.values()) <= CRITERIOS
            or crit.get("a") == crit.get("b")
        ):
            errores.append(f"{pid}: dilema mal formado")
    if tipo == "swipe":
        fuera = [c for c in codigos if c not in vocabulario]
        if fuera:
            errores.append(f"{pid}: tarjetas fuera del catálogo {fuera}")
        sin_cubrir = sorted(
            c.id for c in catalogo.carreras() if not set(c.etiquetas) & set(codigos)
        )
        if sin_cubrir:
            errores.append(f"{pid}: las tarjetas no cubren {sin_cubrir}")
    if tipo == "notas_cursos" and (
        set(codigos) != set(cursos)
        or any(cursos.get(o["codigo"]) != o["etiqueta"] for o in opciones)
    ):
        errores.append(f"{pid}: los cursos no coinciden con el catálogo")


def _validar_rutas(rutas: dict[str, Any], ids: set[str], errores: list[str]) -> None:
    def existe(pid: str, donde: str) -> None:
        if pid not in ids:
            errores.append(f"rutas.{donde}: {pid} no existe")

    for pid in rutas["inicio"]:
        existe(pid, "inicio")
    for ruta, plan in rutas["planes"].items():
        if ruta not in RUTAS:
            errores.append(f"rutas.planes: ruta desconocida {ruta}")
        for pid in plan:
            existe(pid, f"planes.{ruta}")
    for regla in rutas["reglas"]:
        existe(regla["pregunta"], "reglas")
        if "ancla" in regla:
            existe(regla["ancla"], "reglas.ancla")
        if regla["condicion"] not in CONDICIONES:
            errores.append(f"rutas.reglas: condición desconocida {regla['condicion']}")
        if regla["accion"] not in ACCIONES_RUTA:
            errores.append(f"rutas.reglas: acción desconocida {regla['accion']}")
    for clave in ("dilemas", "dilemas_familia", "medicion_final"):
        for pid in rutas[clave]:
            existe(pid, clave)
    for clave in ("feedback", "compartir", "cierre"):
        existe(rutas[clave], clave)
    if set(rutas["prioridad"]) != RUTAS or rutas["por_defecto"] not in RUTAS:
        errores.append("rutas: prioridad o por_defecto inválidos")
    if not set(rutas.get("rutas_sin_dilemas") or []) <= RUTAS:
        errores.append("rutas.rutas_sin_dilemas: ruta desconocida")

    usadas = (
        set(rutas["inicio"])
        | {q for plan in rutas["planes"].values() for q in plan}
        | {r["pregunta"] for r in rutas["reglas"]}
        | set(rutas["dilemas"])
        | set(rutas["dilemas_familia"])
        | set(rutas["medicion_final"])
        | {
            rutas["feedback"],
            rutas["compartir"],
            rutas["cierre"],
            "R_presion",
            "R_continuar",
        }
    )
    sin_uso = ids - usadas
    if sin_uso:
        errores.append(f"preguntas que ninguna ruta usa: {sorted(sin_uso)}")


def _pregunta(p: dict[str, Any]) -> Pregunta:
    return Pregunta(
        id=p["id"],
        estado=p["estado"],
        tipo=p["tipo"],
        texto=p["texto"],
        opciones=tuple(
            Opcion(
                codigo=o["codigo"],
                etiqueta=o["etiqueta"],
                descripcion=o.get("descripcion"),
                efectos=o.get("efectos") or {},
                requiere_carrera=o.get("requiere_carrera", True),
            )
            for o in p.get("opciones") or []
        ),
        ayuda=p.get("ayuda"),
        min_selecciones=p.get("min_selecciones", 1),
        max_selecciones=p.get("max_selecciones", 1),
        permite_saltar=p.get("permite_saltar", False),
        permite_texto=p.get("permite_texto", False),
        alimenta=p.get("alimenta"),
        criterios=p.get("criterios") or {},
        marcadores=tuple(p.get("marcadores") or ()),
        efectos_si_salta=p.get("efectos_si_salta") or {},
    )


def cargar_banco(ruta: Path, catalogo: CatalogoPort) -> Banco:
    with ruta.open(encoding="utf-8") as archivo:
        datos = yaml.safe_load(archivo) or {}

    errores: list[str] = []
    preguntas_crudas = datos.get("preguntas") or []
    ids = [str(p.get("id")) for p in preguntas_crudas]
    repetidos = sorted({pid for pid in ids if ids.count(pid) > 1})
    if repetidos:
        errores.append(f"ids de pregunta repetidos: {repetidos}")
    for p in preguntas_crudas:
        _validar_pregunta(p, set(ids), catalogo, errores)
    rutas = datos.get("rutas")
    avisos = datos.get("avisos")
    if not isinstance(rutas, dict) or not isinstance(avisos, dict):
        errores.append("faltan las secciones rutas o avisos")
    else:
        try:
            _validar_rutas(rutas, set(ids), errores)
        except (KeyError, TypeError) as error:
            errores.append(f"rutas: falta o está mal la clave {error}")
    if errores:
        raise BancoInvalido(errores)

    assert isinstance(rutas, dict) and isinstance(avisos, dict)
    riesgo = avisos["riesgo"]
    return Banco(
        version=str(datos.get("version")),
        preguntas={p["id"]: _pregunta(p) for p in preguntas_crudas},
        rutas=Rutas(
            inicio=tuple(rutas["inicio"]),
            prioridad=tuple(rutas["prioridad"]),
            por_defecto=rutas["por_defecto"],
            planes={r: tuple(plan) for r, plan in rutas["planes"].items()},
            reglas=tuple(
                Regla(r["condicion"], r["accion"], r["pregunta"], r.get("ancla"))
                for r in rutas["reglas"]
            ),
            dilemas=tuple(rutas["dilemas"]),
            rutas_sin_dilemas=frozenset(rutas.get("rutas_sin_dilemas") or ()),
            feedback=rutas["feedback"],
            medicion_final=tuple(rutas["medicion_final"]),
            compartir=rutas["compartir"],
            dilemas_familia=tuple(rutas["dilemas_familia"]),
            cierre=rutas["cierre"],
        ),
        avisos=Avisos(
            riesgo_texto=riesgo["texto"],
            riesgo_lineas=tuple(
                LineaAyuda(x["nombre"], x["descripcion"]) for x in riesgo["lineas"]
            ),
            sede=avisos["sede"],
            primer_paso=avisos["primer_paso"],
            codigo_retorno=avisos["codigo_retorno"],
        ),
    )
