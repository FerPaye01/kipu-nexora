"""Configuración del backend (docs/plan-backend.md, sección 10).

Lee las variables de entorno y el archivo backend/.env. Las variables de entorno
ganan sobre el archivo. Las rutas relativas se resuelven desde backend/, así que
da igual desde qué carpeta se arranque.

Falla al arrancar si el proveedor elegido no tiene su clave.
"""

from __future__ import annotations

from pathlib import Path
from typing import Literal

from pydantic import (
    PositiveFloat,
    PositiveInt,
    SecretStr,
    field_validator,
    model_validator,
)
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[1]


def _tiene_valor(secreto: SecretStr | None) -> bool:
    return secreto is not None and secreto.get_secret_value().strip() != ""


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        env_ignore_empty=True,  # "CLAVE=" en .env cuenta como no definida
        extra="ignore",
    )

    # ---------- Secretos: solo en .env, nunca en el repo ----------
    gemini_api_key: SecretStr | None = None
    openrouter_api_key: SecretStr | None = None
    supabase_secret_key: SecretStr | None = None

    # ---------- IA ----------
    llm_provider: Literal["reglas", "gemini", "openrouter"] = "reglas"
    gemini_model: str | None = None
    openrouter_model: str | None = None
    ia_timeout_segundos: PositiveFloat = 6
    ia_reformular: bool = (
        False  # acordado el 02-12: Gemini solo interpreta el texto libre
    )

    # ---------- Datos (relativos a backend/) ----------
    catalog_path: Path = Path("data/manantial-carreras.csv")
    extended_catalog_path: Path = Path("data/carreras-ampliadas.csv")
    profiles_path: Path = Path("data/manantial-perfiles.csv")
    banco_path: Path = Path("data/banco-preguntas.yaml")
    sinonimos_path: Path = Path("data/sinonimos-gustos.yaml")
    riesgo_path: Path = Path("data/riesgo-palabras.yaml")
    eventos_path: Path = Path("var/eventos.jsonl")

    # ---------- Sesiones ----------
    sesiones_backend: Literal["memoria", "supabase"] = "memoria"
    supabase_url: str | None = None
    sesion_ttl_minutos: PositiveInt = 120
    codigo_retorno_dias: PositiveInt = 7

    # ---------- Límites por minuto ----------
    limite_turnos_por_minuto: PositiveInt = 30
    limite_sesiones_nuevas_por_minuto: PositiveInt = 20
    limite_retomar_por_minuto: PositiveInt = 10

    # ---------- CORS: uno o varios orígenes separados por coma ----------
    frontend_origin: str = "http://localhost:5173"

    @field_validator(
        "catalog_path",
        "extended_catalog_path",
        "profiles_path",
        "banco_path",
        "sinonimos_path",
        "riesgo_path",
        "eventos_path",
    )
    @classmethod
    def _relativa_a_backend(cls, ruta: Path) -> Path:
        return ruta if ruta.is_absolute() else BACKEND_DIR / ruta

    @model_validator(mode="after")
    def _exigir_claves(self) -> Settings:
        faltan: list[str] = []
        if self.llm_provider == "gemini" and not _tiene_valor(self.gemini_api_key):
            faltan.append("LLM_PROVIDER=gemini requiere GEMINI_API_KEY")
        if self.llm_provider == "gemini" and not (self.gemini_model or "").strip():
            faltan.append("LLM_PROVIDER=gemini requiere GEMINI_MODEL")
        if self.llm_provider == "openrouter" and not _tiene_valor(
            self.openrouter_api_key
        ):
            faltan.append("LLM_PROVIDER=openrouter requiere OPENROUTER_API_KEY")
        if (
            self.llm_provider == "openrouter"
            and not (self.openrouter_model or "").strip()
        ):
            faltan.append("LLM_PROVIDER=openrouter requiere OPENROUTER_MODEL")
        if self.sesiones_backend == "supabase":
            if not _tiene_valor(self.supabase_secret_key):
                faltan.append("SESIONES_BACKEND=supabase requiere SUPABASE_SECRET_KEY")
            if not (self.supabase_url or "").strip():
                faltan.append("SESIONES_BACKEND=supabase requiere SUPABASE_URL")
        if faltan:
            raise ValueError(
                "Configuración incompleta en backend/.env: " + "; ".join(faltan) + "."
            )
        return self

    @property
    def origenes_frontend(self) -> list[str]:
        """Orígenes permitidos por CORS, a partir de FRONTEND_ORIGIN."""
        return [
            origen.strip()
            for origen in self.frontend_origin.split(",")
            if origen.strip()
        ]
