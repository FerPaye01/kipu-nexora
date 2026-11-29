"""Prueba de humo de la Fase 0: la app arranca y responde /api/v1/health."""


def test_health_responde_estado_y_contrato(client):
    respuesta = client.get("/api/v1/health")

    assert respuesta.status_code == 200
    assert respuesta.json() == {"estado": "ok", "contrato": "0.2"}
