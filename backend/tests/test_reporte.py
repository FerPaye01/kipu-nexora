"""Reporte agregado: solo celdas con ≥ 5 sesiones (Fase 6 de plan-backend.md)."""

import importlib.util

from falso_supabase import CLAVE, URL, SupabaseFalso

from config import BACKEND_DIR

ruta = BACKEND_DIR / "scripts" / "reporte_agregado.py"
spec = importlib.util.spec_from_file_location("reporte_agregado", ruta)
reporte = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reporte)


def evento(sid, pregunta_id, tipo="respuesta", codigos=(), estado="S2", latencia="<5s"):
    return {
        "session_id": sid,
        "pregunta_id": pregunta_id,
        "tipo": tipo,
        "codigos": list(codigos),
        "estado": estado,
        "latencia": latencia,
    }


def eventos_de_prueba():
    eventos = []
    for n in range(7):
        sid = f"s{n}"
        eventos.append(evento(sid, "S1_descripcion", tipo="salto", estado="S1"))
        codigo = "dinero" if n < 5 else "ahora_no"
        eventos.append(evento(sid, "S2_dificultad", codigos=[codigo], latencia=">60s"))
        if n < 5:  # 5 se van en las notas
            eventos.append(
                evento(sid, "S3_notas", codigos=["matematica=A"], estado="S3")
            )
        else:  # 2 llegan al cierre
            eventos.append(
                evento(sid, "S8_siguiente_paso", codigos=["terminar"], estado="S8")
            )
    return eventos


def test_celdas_con_menos_de_5_sesiones_se_ocultan():
    texto = reporte.armar_reporte(eventos_de_prueba())

    assert "Sesiones: 7." in texto
    assert "| S1_descripcion | 7 | 100 % | 0 % |" in texto
    assert "| S2_dificultad | 7 | 0 % | 100 % |" in texto
    assert "| S2_dificultad | dinero | 5 |" in texto
    assert "| S2_dificultad | ahora_no | <5 |" in texto
    assert "| S8_siguiente_paso | <5 | — | — |" in texto  # sin porcentajes


def test_donde_abandonan():
    texto = reporte.armar_reporte(eventos_de_prueba())
    abandono = texto.split("## 3. Dónde abandonan")[1]
    assert "| S3_notas | 5 |" in abandono
    assert "S8_siguiente_paso" not in abandono


def test_con_pocas_sesiones_no_muestra_numeros():
    texto = reporte.armar_reporte(eventos_de_prueba()[:3])  # una sola sesión
    assert "Sesiones: <5." in texto
    assert "| S2_dificultad | dinero | <5 |" in texto


def test_lee_la_tabla_eventos_de_supabase():
    falso = SupabaseFalso()
    falso.tablas["eventos"] = [
        {"id": i + 1, **e} for i, e in enumerate(eventos_de_prueba())
    ]
    filas = reporte.leer_supabase(URL, CLAVE, cliente=falso.cliente_sync())
    assert len(filas) == len(eventos_de_prueba())


def test_leer_jsonl_inexistente_da_lista_vacia(tmp_path):
    assert reporte.leer_jsonl(tmp_path / "no-existe.jsonl") == []
