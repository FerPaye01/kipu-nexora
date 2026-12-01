"""Sesiones en Supabase (docs/plan-backend.md, §6.4 y §6.7). Fase 6, opcional.

Usa la API REST de Supabase (PostgREST) con `httpx`, sin SDK extra. La tabla
está en `scripts/supabase-esquema.sql`. Con esto, el código de retorno
sobrevive a un reinicio del servidor.

- `obtener` y `obtener_por_codigo` ignoran las filas vencidas; las vencidas se
  borran como máximo una vez por hora.
- `guardar` hace `update ... where id = … and version = …`; si no actualiza
  ninguna fila → ConflictoDeVersion. La primera vez inserta.
"""

from __future__ import annotations

import logging
from collections.abc import Callable
from dataclasses import asdict, fields
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import UUID

import httpx

from domain.modelos import Perfil, Sesion
from domain.puertos import ConflictoDeVersion

log = logging.getLogger("nexora.supabase")

CAMPOS_FECHA = ("vence_en", "pregunta_enviada_en", "creada_en", "actualizada_en")
PURGA_CADA = timedelta(hours=1)


def ahora_utc() -> datetime:
    return datetime.now(UTC)


def cabeceras(clave: str) -> dict[str, str]:
    """`apikey` siempre; `Authorization` solo si la clave es un JWT (claves antiguas).

    Las claves secretas nuevas (`sb_secret_…`) van solo en `apikey`.
    """
    datos = {"apikey": clave, "Content-Type": "application/json"}
    if clave.startswith("eyJ"):
        datos["Authorization"] = f"Bearer {clave}"
    return datos


# ---------- Sesion ↔ JSON (solo códigos e ids: no hay texto libre que guardar) ----------


def _a_json(valor: Any) -> Any:
    if isinstance(valor, set | frozenset):
        return sorted(valor, key=str)
    if isinstance(valor, datetime):
        return valor.isoformat()
    if isinstance(valor, UUID):
        return str(valor)
    if isinstance(valor, dict):
        return {k: _a_json(v) for k, v in valor.items()}
    if isinstance(valor, list | tuple):
        return [_a_json(v) for v in valor]
    return valor


def sesion_a_json(sesion: Sesion) -> dict[str, Any]:
    return _a_json(asdict(sesion))


def sesion_desde_json(datos: dict[str, Any]) -> Sesion:
    perfil_datos = dict(datos["perfil"])
    for campo in ("etiquetas", "areas", "preocupaciones", "dificultades"):
        perfil_datos[campo] = set(perfil_datos.get(campo) or [])
    valores = {f.name: datos[f.name] for f in fields(Sesion) if f.name in datos}
    valores["id"] = UUID(datos["id"])
    valores["perfil"] = Perfil(**perfil_datos)
    for campo in ("banderas", "excluidas"):
        valores[campo] = set(valores.get(campo) or [])
    valores["reglas_aplicadas"] = {
        int(i) for i in valores.get("reglas_aplicadas") or []
    }
    for campo in CAMPOS_FECHA:
        if valores.get(campo):
            valores[campo] = datetime.fromisoformat(valores[campo])
    return Sesion(**valores)


class SesionesSupabase:
    def __init__(
        self,
        url: str,
        clave: str,
        ttl_minutos: int,
        codigo_dias: int,
        cliente: httpx.AsyncClient | None = None,
        reloj: Callable[[], datetime] = ahora_utc,
    ) -> None:
        self._tabla = f"{url.rstrip('/')}/rest/v1/sesiones"
        self._cabeceras = cabeceras(clave)
        self._cliente = cliente or httpx.AsyncClient(timeout=10)
        self._ttl = timedelta(minutes=ttl_minutos)
        self._dias = timedelta(days=codigo_dias)
        self._reloj = reloj
        self._ultima_purga: datetime | None = None

    async def _purgar(self) -> None:
        ahora = self._reloj()
        if self._ultima_purga and ahora - self._ultima_purga < PURGA_CADA:
            return
        self._ultima_purga = ahora
        try:
            respuesta = await self._cliente.delete(
                self._tabla,
                params={"vence_en": f"lt.{ahora.isoformat()}"},
                headers=self._cabeceras,
            )
            respuesta.raise_for_status()
        except httpx.HTTPError as error:
            log.warning(
                "No se pudieron borrar sesiones vencidas (%s)", type(error).__name__
            )

    async def _buscar(self, filtro: dict[str, str]) -> Sesion | None:
        await self._purgar()
        params = {
            **filtro,
            "vence_en": f"gt.{self._reloj().isoformat()}",
            "select": "datos,version",
        }
        respuesta = await self._cliente.get(
            self._tabla, params=params, headers=self._cabeceras
        )
        respuesta.raise_for_status()
        filas = respuesta.json()
        if not filas:
            return None
        sesion = sesion_desde_json(filas[0]["datos"])
        sesion.version = filas[0]["version"]
        return sesion

    async def obtener(self, id: UUID) -> Sesion | None:
        return await self._buscar({"id": f"eq.{id}"})

    async def obtener_por_codigo(self, codigo: str) -> Sesion | None:
        return await self._buscar({"codigo_retorno": f"eq.{codigo}"})

    async def guardar(self, sesion: Sesion, version_esperada: int) -> None:
        ahora = self._reloj()
        nueva = version_esperada + 1
        sesion.actualizada_en = ahora
        sesion.creada_en = sesion.creada_en or ahora
        sesion.vence_en = ahora + (self._dias if sesion.codigo_retorno else self._ttl)
        datos = sesion_a_json(sesion)
        datos["version"] = nueva
        fila = {
            "codigo_retorno": sesion.codigo_retorno,
            "datos": datos,
            "version": nueva,
            "actualizada_en": ahora.isoformat(),
            "vence_en": sesion.vence_en.isoformat(),
        }
        if version_esperada == 0:
            respuesta = await self._cliente.post(
                self._tabla,
                json={"id": str(sesion.id), **fila},
                headers={**self._cabeceras, "Prefer": "return=minimal"},
            )
            if respuesta.status_code == 409:
                raise ConflictoDeVersion(str(sesion.id))
            respuesta.raise_for_status()
        else:
            respuesta = await self._cliente.patch(
                self._tabla,
                params={"id": f"eq.{sesion.id}", "version": f"eq.{version_esperada}"},
                json=fila,
                headers={**self._cabeceras, "Prefer": "return=representation"},
            )
            respuesta.raise_for_status()
            if not respuesta.json():
                raise ConflictoDeVersion(str(sesion.id))
        sesion.version = nueva
