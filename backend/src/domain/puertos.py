"""Puertos del dominio (docs/plan-backend.md, §6.1).

Solo hay puerto donde hay una dependencia real que puede cambiar: catálogo,
IA, sesiones y registro de eventos.
"""

from __future__ import annotations

from typing import Protocol
from uuid import UUID

from domain.modelos import Carrera, EventoAnonimo, Extraccion, PerfilDemo, Sesion


class ConflictoDeVersion(Exception):
    """Otro turno guardó la sesión antes (la aplicación responde 409)."""


class CatalogoPort(Protocol):
    def carreras(self) -> list[Carrera]: ...

    def perfiles_demo(self) -> list[PerfilDemo]: ...

    def vocabulario(self) -> dict[str, str]:
        """slug → texto original de cada etiqueta de `intereses_afines`."""
        ...

    def cursos(self) -> dict[str, str]:
        """slug → nombre de cada curso de `cursos_relacionados`."""
        ...


class AgenteIAPort(Protocol):
    async def extraer(self, texto: str) -> Extraccion: ...

    async def reformular(self, texto_base: str) -> str: ...


class SesionesPort(Protocol):
    async def obtener(self, id: UUID) -> Sesion | None:
        """Devuelve una copia: si el turno falla a la mitad, lo guardado no cambia."""
        ...

    async def obtener_por_codigo(self, codigo: str) -> Sesion | None: ...

    async def guardar(self, sesion: Sesion, version_esperada: int) -> None:
        """Lanza ConflictoDeVersion si la versión guardada no es la esperada."""
        ...


class RegistroEventosPort(Protocol):
    async def registrar(self, evento: EventoAnonimo) -> None: ...
