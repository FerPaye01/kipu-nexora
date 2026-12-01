"""Rúbrica pública con los 10 perfiles (logica-orientacion §9; plan-backend §12).

Cada perfil se manda como `current_profile`: ≥ 3 opciones; P09 sin
`sin_ruta_publica`; P04 y P07 con aviso de sede; todas con `origen_dato` y porqué.
"""

import pytest
from apoyo_api import turno

IDS = [f"P{n:02d}" for n in range(1, 11)]


@pytest.fixture
def perfiles(client):
    return {p["id"]: p for p in client.get("/api/v1/profiles").json()}


@pytest.mark.parametrize("perfil_id", IDS)
def test_rubrica(client, banco, perfiles, perfil_id):
    perfil = {k: v for k, v in perfiles[perfil_id].items() if k not in ("id", "ciudad")}
    datos = turno(client, current_profile=perfil)

    assert datos["status"] == "ready"
    assert datos["estado"] == "S5"
    assert datos["pregunta"]["id"] == "S6_feedback"
    recomendaciones = datos["recommendations"]
    assert len(recomendaciones) >= 3
    for r in recomendaciones:
        assert r["origen_dato"] == "oficial_manantial"
        assert r["por_que_encaja_estudiante"]
        assert r["viabilidad_economica"]
    if perfil_id == "P09":
        assert all(r["estado_economico"] != "sin_ruta_publica" for r in recomendaciones)
    con_sede = all(
        banco.avisos.sede in r["resumen_familia"]["alerta_o_consejo"]
        for r in recomendaciones
    )
    assert con_sede is (perfil_id in ("P04", "P07"))
