"""Prueba de humo: la app arranca con los datos reales y responde /api/v1/health."""


def test_health_responde_estado_y_contrato(client):
    respuesta = client.get("/api/v1/health")

    assert respuesta.status_code == 200
    assert respuesta.json() == {
        "estado": "ok",
        "contrato": "0.2",
        "carreras": 40,
        "banco": "1.0",
        "proveedor_ia": "reglas",
    }
