"""Configuración de la Fase 0 (docs/plan-backend.md, sección 10)."""

import pytest
from pydantic import ValidationError

from config import BACKEND_DIR, Settings


def test_env_example_carga_con_valores_por_defecto_seguros():
    # Los scripts copian .env.example a .env: tiene que cargar tal cual,
    # con sus comentarios al final de línea y sus claves vacías.
    settings = Settings(_env_file=BACKEND_DIR / ".env.example")

    assert settings.llm_provider == "reglas"
    assert settings.sesiones_backend == "memoria"
    assert settings.gemini_api_key is None
    assert settings.gemini_model is None
    assert settings.ia_timeout_segundos == 6
    assert settings.catalog_path == BACKEND_DIR / "data" / "manantial-carreras.csv"
    assert settings.origenes_frontend == ["http://localhost:5173"]


@pytest.mark.parametrize(
    ("variables", "falta"),
    [
        ({"llm_provider": "gemini"}, "GEMINI_API_KEY"),
        ({"llm_provider": "openrouter"}, "OPENROUTER_API_KEY"),
        ({"sesiones_backend": "supabase"}, "SUPABASE_SECRET_KEY"),
    ],
)
def test_falla_al_arrancar_sin_la_clave_del_proveedor(variables, falta):
    with pytest.raises(ValidationError, match=falta):
        Settings(_env_file=None, **variables)


def test_la_clave_no_aparece_al_imprimir_la_configuracion():
    settings = Settings(
        _env_file=None,
        llm_provider="gemini",
        gemini_api_key="clave-de-prueba",
        gemini_model="modelo-de-prueba",
    )

    assert "clave-de-prueba" not in repr(settings)


@pytest.mark.parametrize(
    ("variables", "falta"),
    [
        ({"llm_provider": "gemini", "gemini_api_key": "x"}, "GEMINI_MODEL"),
        ({"llm_provider": "openrouter", "openrouter_api_key": "x"}, "OPENROUTER_MODEL"),
    ],
)
def test_proveedor_de_ia_sin_modelo_no_arranca(variables, falta):
    with pytest.raises(ValidationError, match=falta):
        Settings(_env_file=None, **variables)
