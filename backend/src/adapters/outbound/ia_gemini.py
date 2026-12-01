"""IA con Gemini (SDK `google-genai`, salida estructurada; plan §6.6, ADR 0002).

El modelo sale de GEMINI_MODEL. Las reglas comunes (tiempo, respaldo y guardas)
están en `AgenteConRespaldo`.
"""

from __future__ import annotations

from google import genai
from google.genai import types
from pydantic import BaseModel

from adapters.outbound.ia_reglas import AgenteConRespaldo


class IAGemini(AgenteConRespaldo):
    nombre = "gemini"

    def __init__(self, api_key: str, modelo: str, **kwargs) -> None:
        super().__init__(**kwargs)
        self._cliente = genai.Client(api_key=api_key)
        self._modelo = modelo

    async def _generar(self, sistema: str, texto: str, esquema: type[BaseModel]) -> str:
        respuesta = await self._cliente.aio.models.generate_content(
            model=self._modelo,
            contents=texto,
            config=types.GenerateContentConfig(
                system_instruction=sistema,
                response_mime_type="application/json",
                # `response_schema` rechaza `additionalProperties` (400 INVALID_ARGUMENT);
                # `response_json_schema` acepta el JSON Schema completo de Pydantic.
                response_json_schema=esquema.model_json_schema(),
                temperature=0,
            ),
        )
        return respuesta.text or ""
