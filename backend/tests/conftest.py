"""Configuración común de las pruebas.

Las pruebas corren siempre con LLM_PROVIDER=reglas (sin internet) y sin depender
de la backend/.env de cada persona.
"""

import os

# main.py crea `app` al importarse: estas variables ganan sobre backend/.env y
# evitan que una configuración local (por ejemplo, gemini sin clave) rompa las pruebas.
os.environ["LLM_PROVIDER"] = "reglas"
os.environ["SESIONES_BACKEND"] = "memoria"

import pytest
from fastapi.testclient import TestClient

from config import Settings
from main import create_app


@pytest.fixture
def settings() -> Settings:
    return Settings(_env_file=None, llm_provider="reglas", sesiones_backend="memoria")


@pytest.fixture
def client(settings: Settings):
    with TestClient(create_app(settings)) as cliente:
        yield cliente
