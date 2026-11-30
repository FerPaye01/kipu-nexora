"""Puertos del dominio (docs/plan-backend.md, §6.1).

Solo hay puerto donde hay una dependencia real que puede cambiar. Las fases
siguientes suman los de IA, sesiones y registro de eventos.
"""

from __future__ import annotations

from typing import Protocol

from domain.modelos import Carrera, PerfilDemo


class CatalogoPort(Protocol):
    def carreras(self) -> list[Carrera]: ...

    def perfiles_demo(self) -> list[PerfilDemo]: ...

    def vocabulario(self) -> dict[str, str]:
        """slug → texto original de cada etiqueta de `intereses_afines`."""
        ...

    def cursos(self) -> dict[str, str]:
        """slug → nombre de cada curso de `cursos_relacionados`."""
        ...
