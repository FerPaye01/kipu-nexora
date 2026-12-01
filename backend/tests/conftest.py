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

from adapters.outbound.banco_yaml import cargar_banco
from adapters.outbound.catalogo_csv import CatalogoCSV, cargar_sinonimos
from config import BACKEND_DIR, Settings
from domain.flujo import Contexto
from domain.modelos import Banco, Carrera
from main import create_app

DATOS = BACKEND_DIR / "data"


@pytest.fixture
def settings(tmp_path) -> Settings:
    return Settings(
        _env_file=None,
        llm_provider="reglas",
        sesiones_backend="memoria",
        eventos_path=tmp_path / "eventos.jsonl",
    )


@pytest.fixture
def client(settings: Settings):
    with TestClient(create_app(settings)) as cliente:
        yield cliente


@pytest.fixture(scope="session")
def catalogo() -> CatalogoCSV:
    return CatalogoCSV(
        DATOS / "manantial-carreras.csv", DATOS / "manantial-perfiles.csv"
    )


@pytest.fixture(scope="session")
def carreras(catalogo: CatalogoCSV) -> dict[str, Carrera]:
    return {carrera.id: carrera for carrera in catalogo.carreras()}


@pytest.fixture(scope="session")
def vocabulario(catalogo: CatalogoCSV) -> dict[str, str]:
    return catalogo.vocabulario()


@pytest.fixture(scope="session")
def sinonimos(vocabulario: dict[str, str]) -> dict[str, tuple[str, ...]]:
    return cargar_sinonimos(DATOS / "sinonimos-gustos.yaml", vocabulario)


@pytest.fixture(scope="session")
def banco(catalogo: CatalogoCSV) -> Banco:
    return cargar_banco(DATOS / "banco-preguntas.yaml", catalogo)


@pytest.fixture(scope="session")
def ctx(catalogo: CatalogoCSV, banco: Banco) -> Contexto:
    return Contexto(
        banco=banco,
        carreras=tuple(catalogo.carreras()),
        vocabulario=catalogo.vocabulario(),
        cursos=catalogo.cursos(),
    )
