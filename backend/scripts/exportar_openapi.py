"""
Escribe docs/openapi.json y docs/ejemplos/ sin levantar el servidor
(docs/plan-backend.md, §11 y §12).

Uso, desde la carpeta backend/ (con el entorno .venv activo):
    python scripts/exportar_openapi.py

El frontend genera sus tipos con:
    npx openapi-typescript ../docs/openapi.json -o src/shared/api/tipos.ts
y usa docs/ejemplos/*.json como fixtures: respuestas completas del backend real.

Siempre usa LLM_PROVIDER=reglas y sesiones en memoria: el contrato no depende
del proveedor de IA ni de la .env local, y no hace falta ninguna clave.
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
DOCS = BACKEND.parent / "docs"
sys.path.insert(0, str(BACKEND / "src"))

# main.py crea `app` al importarse: estas variables ganan sobre backend/.env.
os.environ["LLM_PROVIDER"] = "reglas"
os.environ["SESIONES_BACKEND"] = "memoria"

from fastapi.testclient import TestClient

from config import Settings
from main import create_app

TURNO = "/api/v1/orientation/turn"
RETOMAR = "/api/v1/orientation/resume"


def _ajustes(eventos: Path) -> Settings:
    return Settings(
        _env_file=None,
        llm_provider="reglas",
        sesiones_backend="memoria",
        eventos_path=eventos,
    )


def contrato() -> str:
    """El OpenAPI como texto estable (mismo orden y formato en cada corrida)."""
    app = create_app(_ajustes(Path(os.devnull)))
    return json.dumps(app.openapi(), ensure_ascii=False, indent=2) + "\n"


# ---------- Ejemplos (docs/ejemplos/) ----------

NOTAS = {
    "matematica": "A",
    "comunicacion": "A",
    "ciencia_y_tecnologia": "B",
    "ciencias_sociales": "A",
    "ingles": "B",
    "arte_y_cultura": "AD",
    "educacion_para_el_trabajo": "B",
}


def _respuesta_por_defecto(p: dict) -> dict:
    if p["tipo"] == "texto_corto":
        return {"pregunta_id": p["id"], "codigos": []}
    if p["tipo"] == "notas_cursos":
        return {"pregunta_id": p["id"], "valor": NOTAS}
    if p["tipo"] == "swipe":
        return {"pregunta_id": p["id"], "codigos": ["creatividad", "diseno"]}
    codigo = {"escala_5": "3", "dilema": "igual", "feedback": "continuar"}.get(
        p["tipo"]
    )
    return {"pregunta_id": p["id"], "codigos": [codigo or p["opciones"][0]["codigo"]]}


class Recorrido:
    def __init__(self, cliente: TestClient) -> None:
        self.cliente = cliente

    def turno(self, **cuerpo) -> dict:
        r = self.cliente.post(TURNO, json=cuerpo)
        r.raise_for_status()
        return r.json()

    def hasta(self, datos: dict, condicion, elecciones: dict | None = None) -> dict:
        """Responde hasta que `condicion(datos)` se cumpla."""
        elecciones = elecciones or {}
        for _ in range(60):
            if condicion(datos):
                return datos
            p = datos["pregunta"]
            eleccion = elecciones.get(p["id"])
            respuesta = (
                {"pregunta_id": p["id"], "codigos": eleccion}
                if eleccion
                else _respuesta_por_defecto(p)
            )
            datos = self.turno(session_id=datos["session_id"], respuesta=respuesta)
        raise RuntimeError("El recorrido de ejemplo no terminó")


def ejemplos() -> dict[str, dict]:
    """Una respuesta real por caso del contrato (plan §12)."""
    with TestClient(create_app(_ajustes(Path(os.devnull)))) as cliente:
        r = Recorrido(cliente)
        es = lambda pid: lambda d: d["pregunta"] and d["pregunta"]["id"] == pid

        pregunta = r.hasta(r.turno(modo="solo"), es("S2_dificultad"))
        reto = r.hasta(
            r.turno(modo="solo"),
            es("S3_reto"),
            {"S2_dificultad": ["no_conozco_carreras"]},
        )

        perfil = cliente.get("/api/v1/profiles").json()[0]
        perfil = {k: v for k, v in perfil.items() if k not in ("id", "ciudad")}
        recomendaciones = r.turno(current_profile=perfil)

        aviso = r.turno(message="A veces siento que no quiero vivir")

        dilemas = {
            "S2_dificultad": ["familia_otra_cosa"],
            "R_presion": ["tenso"],
            "S4_gusto_vs_facilidad": ["a"],
            "S4_gusto_vs_viabilidad": ["a"],
            "S7_compartir": ["ahora"],
            "S7_familia_gusto_vs_facilidad": ["b"],
            "S7_familia_gusto_vs_viabilidad": ["b"],
            "S7_familia_facilidad_vs_viabilidad": ["b"],
        }
        familia = r.hasta(
            r.turno(modo="solo"), lambda d: d["family_comparison_note"], dilemas
        )
        cierre = r.hasta(familia, lambda d: d["pregunta"] is None)

        codigo = r.hasta(
            r.turno(modo="familia_diferida"),
            lambda d: d["codigo_retorno"],
            {"S2_dificultad": ["ya_tengo_idea"]},
        )

        viejo = cliente.post(
            TURNO,
            json={
                "session_id": pregunta["session_id"],
                "respuesta": {"pregunta_id": "S0_aviso", "codigos": ["entendido"]},
            },
        )
        return {
            "turno-pregunta.json": pregunta,
            "turno-reto.json": reto,
            "turno-recomendaciones.json": recomendaciones,
            "turno-aviso-riesgo.json": aviso,
            "turno-codigo-retorno.json": codigo,
            "turno-familia.json": familia,
            "turno-cierre.json": cierre,
            "error-409.json": viejo.json(),
        }


def main() -> int:
    DOCS.mkdir(parents=True, exist_ok=True)
    (DOCS / "openapi.json").write_text(contrato(), encoding="utf-8")
    carpeta = DOCS / "ejemplos"
    carpeta.mkdir(exist_ok=True)
    for nombre, datos in ejemplos().items():
        texto = json.dumps(datos, ensure_ascii=False, indent=2) + "\n"
        (carpeta / nombre).write_text(texto, encoding="utf-8")
    print(f"OpenAPI y ejemplos escritos en {DOCS}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
