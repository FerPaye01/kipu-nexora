"""
Valida backend/data/banco-preguntas.yaml contra el catálogo oficial.

Uso, desde la carpeta backend/:
    pip install pyyaml
    python scripts/validar_banco.py

Sale con código 1 si encuentra errores. La Fase 2 de docs/plan-backend.md
convierte estas reglas en la validación de arranque del backend y en una prueba.
"""
from __future__ import annotations

import csv
import re
import sys
import unicodedata
from pathlib import Path

import yaml

BACKEND = Path(__file__).resolve().parents[1]
CATALOGO = BACKEND / "data" / "manantial-carreras.csv"
BANCO = BACKEND / "data" / "banco-preguntas.yaml"

TIPOS = {
    "opcion_unica", "opcion_multiple", "escala_5", "rango_presupuesto",
    "notas_cursos", "dilema", "texto_corto", "feedback", "swipe",
}
EFECTOS = {
    "ruta", "banderas", "insertar", "modo", "hipotesis", "etiquetas", "areas",
    "ambicion", "presupuesto_soles", "accion", "familia", "cierre", "riesgo", "riesgo_accion",
}
RUTAS = {"exploracion", "informacion", "directa", "conflicto", "corta"}
CRITERIOS = {"gusto", "capacidad", "viabilidad"}
CONDICIONES = {"bandera_dinero", "directa_sin_hipotesis", "hay_hipotesis", "contradiccion_notas"}
ACCIONES_RUTA = {"mover_al_inicio", "insertar_al_inicio", "insertar_despues_de"}


def slug(texto: str) -> str:
    sin_tildes = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "_", sin_tildes.lower().strip()).strip("_")


def lista(celda: str) -> list[str]:
    return [x.strip() for x in celda.split(";") if x.strip()]


def validar() -> list[str]:
    with CATALOGO.open(encoding="utf-8-sig") as f:
        carreras = list(csv.DictReader(f))
    with BANCO.open(encoding="utf-8") as f:
        banco = yaml.safe_load(f)

    vocabulario = {slug(t) for c in carreras for t in lista(c["intereses_afines"])}
    areas = {c["area"] for c in carreras}
    cursos = {slug(n): n for c in carreras for n in lista(c["cursos_relacionados"])}

    errores: list[str] = []
    preguntas = {p["id"]: p for p in banco["preguntas"]}
    if len(preguntas) != len(banco["preguntas"]):
        errores.append("hay ids de pregunta repetidos")

    for p in banco["preguntas"]:
        pid = p["id"]
        if not re.fullmatch(r"(S[0-8]|R)_[a-z0-9_]+", pid):
            errores.append(f"{pid}: id inválido")
        if p["estado"] != pid.split("_")[0]:
            errores.append(f"{pid}: el estado no coincide con el prefijo del id")
        if p["tipo"] not in TIPOS:
            errores.append(f"{pid}: tipo desconocido {p['tipo']}")
        if len(p["texto"]) > 300:
            errores.append(f"{pid}: texto de más de 300 caracteres")
        if len(p.get("ayuda") or "") > 160:
            errores.append(f"{pid}: ayuda de más de 160 caracteres")
        marcadores = set(re.findall(r"\{(\w+)\}", p["texto"]))
        if marcadores != set(p.get("marcadores", [])):
            errores.append(f"{pid}: marcadores del texto {marcadores} no coinciden con los declarados")

        opciones = p.get("opciones", [])
        codigos = [o["codigo"] for o in opciones]
        if any(not isinstance(c, str) for c in codigos):
            errores.append(f"{pid}: hay códigos que no son texto (ponlos entre comillas)")
        if len(codigos) != len(set(codigos)):
            errores.append(f"{pid}: códigos de opción repetidos")
        for o in opciones:
            cod = str(o["codigo"])
            if not re.fullmatch(r"[a-z0-9_]{1,40}", cod):
                errores.append(f"{pid}: código inválido {cod}")
            if len(o["etiqueta"]) > 80:
                errores.append(f"{pid}/{cod}: etiqueta de más de 80 caracteres")
            if len(o.get("descripcion") or "") > 160:
                errores.append(f"{pid}/{cod}: descripción de más de 160 caracteres")
            for clave, valor in (o.get("efectos") or {}).items():
                if clave not in EFECTOS:
                    errores.append(f"{pid}/{cod}: efecto desconocido {clave}")
                elif clave == "ruta" and valor not in RUTAS:
                    errores.append(f"{pid}/{cod}: ruta desconocida {valor}")
                elif clave == "etiquetas":
                    errores += [f"{pid}/{cod}: etiqueta fuera del catálogo {t}" for t in valor if t not in vocabulario]
                elif clave == "areas":
                    errores += [f"{pid}/{cod}: área fuera del catálogo {a}" for a in valor if a not in areas]
                elif clave == "insertar":
                    errores += [f"{pid}/{cod}: inserta {q}, que no existe" for q in valor if q not in preguntas]

        minimo, maximo = p.get("min_selecciones", 1), p.get("max_selecciones", 1)
        if minimo > maximo:
            errores.append(f"{pid}: min_selecciones mayor que max_selecciones")
        if p["tipo"] in ("opcion_multiple", "swipe") and maximo > len(opciones):
            errores.append(f"{pid}: max_selecciones mayor que el número de opciones")
        if p["tipo"] == "escala_5" and codigos != ["1", "2", "3", "4", "5"]:
            errores.append(f"{pid}: una escala_5 debe tener los códigos 1 a 5")
        if p["tipo"] == "dilema":
            crit = p.get("criterios", {})
            if (codigos != ["a", "b", "igual"] or set(crit) != {"a", "b"}
                    or not set(crit.values()) <= CRITERIOS or crit.get("a") == crit.get("b")):
                errores.append(f"{pid}: dilema mal formado")
        if p["tipo"] == "swipe":
            fuera = [c for c in codigos if c not in vocabulario]
            if fuera:
                errores.append(f"{pid}: tarjetas fuera del catálogo {fuera}")
            cubiertas = {c["id"] for c in carreras
                         if {slug(t) for t in lista(c["intereses_afines"])} & set(codigos)}
            if len(cubiertas) != len(carreras):
                faltan = sorted({c["id"] for c in carreras} - cubiertas)
                errores.append(f"{pid}: las tarjetas no cubren {faltan}")
        if p["tipo"] == "notas_cursos":
            if set(codigos) != set(cursos) or any(cursos.get(o["codigo"]) != o["etiqueta"] for o in opciones):
                errores.append(f"{pid}: los cursos no coinciden con el catálogo")

    rutas = banco["rutas"]

    def existe(pid: str, donde: str) -> None:
        if pid not in preguntas:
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

    usadas = (set(rutas["inicio"]) | {q for plan in rutas["planes"].values() for q in plan}
              | {r["pregunta"] for r in rutas["reglas"]} | set(rutas["dilemas"])
              | set(rutas["dilemas_familia"]) | set(rutas["medicion_final"])
              | {rutas["feedback"], rutas["compartir"], rutas["cierre"], "R_presion", "R_continuar"})
    sin_uso = set(preguntas) - usadas
    if sin_uso:
        errores.append(f"preguntas que ninguna ruta usa: {sorted(sin_uso)}")
    return errores


def main() -> int:
    errores = validar()
    if errores:
        print("El banco tiene errores:")
        for e in errores:
            print(f"  - {e}")
        return 1
    print("Banco válido.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
