"""
Reporte agregado del registro anónimo (docs/plan-backend.md, §13 Fase 6).

Objetivo (notas-de-decision §7): saber qué preguntas ayudan y cuáles hacen
abandonar. Solo agregados: toda celda con menos de 5 sesiones se muestra "<5".

Uso, desde la carpeta backend/ (con el entorno .venv activo):
    python scripts/reporte_agregado.py                 # lee var/eventos.jsonl
    python scripts/reporte_agregado.py --supabase      # lee la tabla eventos
    python scripts/reporte_agregado.py -o reporte.md   # guarda en un archivo

Tablas (aprobadas el 01-12):
1. Por pregunta: sesiones que la respondieron, % que la saltó y % lento (>60 s).
2. Por opción elegida: sesiones que eligieron cada código.
3. Dónde abandonan: sesiones cuyo último evento fue esa pregunta y que no
   llegaron a S8.
"""

from __future__ import annotations

import argparse
import json
import sys
from collections import defaultdict
from collections.abc import Iterable
from pathlib import Path

import httpx

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND / "src"))

from adapters.outbound.sesiones_supabase import cabeceras
from config import Settings

MINIMO = 5
TIPOS_DE_PREGUNTA = {"respuesta", "salto", "texto", "feedback"}


def _celda(sesiones: int) -> str:
    return str(sesiones) if sesiones >= MINIMO else f"<{MINIMO}"


def _porcentaje(parte: int, total: int) -> str:
    return f"{round(100 * parte / total)} %" if total >= MINIMO else "—"


def armar_reporte(eventos: Iterable[dict]) -> str:
    por_pregunta: dict[str, set[str]] = defaultdict(set)
    saltos: dict[str, set[str]] = defaultdict(set)
    lentas: dict[str, set[str]] = defaultdict(set)
    por_codigo: dict[tuple[str, str], set[str]] = defaultdict(set)
    ultima: dict[str, str] = {}
    llegaron_a_s8: set[str] = set()
    sesiones: set[str] = set()

    for e in eventos:
        sid, pid = e["session_id"], e["pregunta_id"]
        sesiones.add(sid)
        if e["estado"] == "S8" or pid.startswith("S8_"):
            llegaron_a_s8.add(sid)
        if e["tipo"] not in TIPOS_DE_PREGUNTA:
            continue
        ultima[sid] = pid
        por_pregunta[pid].add(sid)
        if e["tipo"] == "salto":
            saltos[pid].add(sid)
        if e.get("latencia") == ">60s":
            lentas[pid].add(sid)
        for codigo in e.get("codigos") or []:
            por_codigo[(pid, codigo)].add(sid)

    abandonos: dict[str, int] = defaultdict(int)
    for sid, pid in ultima.items():
        if sid not in llegaron_a_s8:
            abandonos[pid] += 1

    lineas = [
        "# Reporte agregado del registro anónimo",
        "",
        (
            f"Sesiones: {_celda(len(sesiones))}. Toda celda con menos de {MINIMO} "
            f'sesiones se muestra "<{MINIMO}".'
        ),
        "",
        "## 1. Por pregunta",
        "",
        "| Pregunta | Sesiones | % saltó | % lento (>60 s) |",
        "|---|---|---|---|",
    ]
    for pid in sorted(por_pregunta):
        total = len(por_pregunta[pid])
        lineas.append(
            f"| {pid} | {_celda(total)} | {_porcentaje(len(saltos[pid]), total)} "
            f"| {_porcentaje(len(lentas[pid]), total)} |"
        )
    lineas += [
        "",
        "## 2. Por opción elegida",
        "",
        "| Pregunta | Código | Sesiones |",
        "|---|---|---|",
    ]
    for (pid, codigo), sids in sorted(por_codigo.items()):
        lineas.append(f"| {pid} | {codigo} | {_celda(len(sids))} |")
    lineas += [
        "",
        "## 3. Dónde abandonan",
        "",
        "Sesiones cuyo último evento fue esa pregunta y que no llegaron a S8.",
        "",
        "| Pregunta | Sesiones que se fueron ahí |",
        "|---|---|",
    ]
    for pid, cantidad in sorted(abandonos.items(), key=lambda par: (-par[1], par[0])):
        lineas.append(f"| {pid} | {_celda(cantidad)} |")
    return "\n".join(lineas) + "\n"


def leer_jsonl(ruta: Path) -> list[dict]:
    if not ruta.exists():
        return []
    with ruta.open(encoding="utf-8") as archivo:
        return [json.loads(linea) for linea in archivo if linea.strip()]


def leer_supabase(
    url: str, clave: str, cliente: httpx.Client | None = None
) -> list[dict]:
    """Lee la tabla `eventos` en páginas de 1000, en orden de llegada."""
    cliente = cliente or httpx.Client(timeout=30)
    tabla = f"{url.rstrip('/')}/rest/v1/eventos"
    filas: list[dict] = []
    while True:
        respuesta = cliente.get(
            tabla,
            params={
                "select": "*",
                "order": "id",
                "limit": "1000",
                "offset": str(len(filas)),
            },
            headers=cabeceras(clave),
        )
        respuesta.raise_for_status()
        pagina = respuesta.json()
        filas += pagina
        if len(pagina) < 1000:
            return filas


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Reporte agregado del registro anónimo"
    )
    parser.add_argument("--supabase", action="store_true", help="leer la tabla eventos")
    parser.add_argument("-o", "--salida", type=Path, help="archivo Markdown de salida")
    args = parser.parse_args()

    settings = Settings()
    if args.supabase:
        if not settings.supabase_url or not settings.supabase_secret_key:
            print("Faltan SUPABASE_URL y SUPABASE_SECRET_KEY en backend/.env")
            return 1
        eventos = leer_supabase(
            settings.supabase_url, settings.supabase_secret_key.get_secret_value()
        )
    else:
        eventos = leer_jsonl(settings.eventos_path)

    reporte = armar_reporte(eventos)
    if args.salida:
        args.salida.write_text(reporte, encoding="utf-8")
        print(f"Reporte escrito en {args.salida}")
    else:
        print(reporte)
    return 0


if __name__ == "__main__":
    sys.exit(main())
