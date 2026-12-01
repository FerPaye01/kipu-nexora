"""IA con OpenRouter (`/chat/completions` con `json_schema`; plan §6.6, ADR 0002).

El modelo sale de OPENROUTER_MODEL. Las reglas comunes (tiempo, respaldo y
guardas) están en `AgenteConRespaldo`.
"""

from __future__ import annotations

import httpx
from pydantic import BaseModel

from adapters.outbound.ia_reglas import AgenteConRespaldo

URL = "https://openrouter.ai/api/v1/chat/completions"


class IAOpenRouter(AgenteConRespaldo):
    nombre = "openrouter"

    def __init__(
        self,
        api_key: str,
        modelo: str,
        cliente: httpx.AsyncClient | None = None,
        **kwargs,
    ) -> None:
        super().__init__(**kwargs)
        self._api_key = api_key
        self._modelo = modelo
        self._cliente = cliente or httpx.AsyncClient()

    async def _generar(self, sistema: str, texto: str, esquema: type[BaseModel]) -> str:
        respuesta = await self._cliente.post(
            URL,
            headers={"Authorization": f"Bearer {self._api_key}"},
            json={
                "model": self._modelo,
                "temperature": 0,
                "messages": [
                    {"role": "system", "content": sistema},
                    {"role": "user", "content": texto},
                ],
                "response_format": {
                    "type": "json_schema",
                    "json_schema": {
                        "name": esquema.__name__,
                        "strict": True,
                        "schema": esquema.model_json_schema(),
                    },
                },
            },
        )
        respuesta.raise_for_status()
        return respuesta.json()["choices"][0]["message"]["content"]
