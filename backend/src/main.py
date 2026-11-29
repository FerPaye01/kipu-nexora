"""Punto de entrada de la API de NEXORA AI.

Se arranca desde backend/ con:
    uvicorn main:app --app-dir src --reload --no-access-log --port 8000

create_app() arma la aplicación según la configuración. En la Fase 0 solo expone
GET /api/v1/health; los adaptadores y el resto de rutas llegan en las fases 1 a 4
(docs/plan-backend.md, sección 13).
"""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, FastAPI
from pydantic import BaseModel

from config import Settings

VERSION_CONTRATO = "0.2"


class Salud(BaseModel):
    """Respuesta de GET /api/v1/health.

    En la Fase 3 se suman carreras, banco y proveedor_ia (plan-backend.md, sección 8)
    y el modelo pasa a adapters/inbound/http/esquemas.py.
    """

    estado: Literal["ok"]
    contrato: str


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()

    app = FastAPI(
        title="NEXORA AI",
        version=VERSION_CONTRATO,
        description=(
            "Orientador vocacional para estudiantes de 4.º y 5.º de secundaria. "
            "Contrato v0.2: docs/api-contract.md."
        ),
    )
    app.state.settings = settings

    router = APIRouter(prefix="/api/v1")

    @router.get(
        "/health", response_model=Salud, tags=["sistema"], summary="Estado del servicio"
    )
    async def health() -> Salud:
        return Salud(estado="ok", contrato=VERSION_CONTRATO)

    app.include_router(router)
    return app


app = create_app()
