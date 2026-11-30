"""Entidades y tipos del dominio (docs/plan-backend.md, §5.1).

Python puro: sin FastAPI, sin acceso a archivos y sin red.
"""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass, field
from typing import Literal

Nota = Literal["AD", "A", "B", "C"]
Ambicion = Literal["trabajar_pronto", "formarme_mas", "no_se"]
EstadoHipotesis = Literal["confirmada", "dudosa", "descartada"]
EstadoEconomico = Literal["privada_alcanzable", "publica_o_beca", "sin_ruta_publica"]
NivelRiesgo = Literal["ninguno", "ambiguo", "explicito"]
Criterio = Literal["gusto", "capacidad", "viabilidad"]
OrigenDato = Literal["oficial_manantial", "ampliado_kipu"]

ORIGEN_OFICIAL: OrigenDato = "oficial_manantial"
ORIGEN_AMPLIADO: OrigenDato = "ampliado_kipu"


@dataclass(frozen=True, slots=True)
class Carrera:
    """Una carrera del catálogo. Inmutable: nadie la modifica después de cargarla."""

    id: str
    nombre: str
    tipo: str
    area: str
    duracion_anios: int
    pension_min: int
    pension_max: int
    requisitos: tuple[str, ...]
    cursos: tuple[str, ...]  # nombres, por ejemplo "Matemática"
    etiquetas: tuple[str, ...]  # slugs, por ejemplo "crear_aplicaciones"
    salidas_laborales: tuple[str, ...]
    origen_dato: OrigenDato


@dataclass(frozen=True, slots=True)
class PerfilDemo:
    """Perfil ficticio oficial de manantial-perfiles.csv (P01–P10)."""

    id: str
    edad: int
    grado: str
    ciudad: str
    intereses: tuple[str, ...]
    fortalezas: tuple[str, ...]
    notas: Mapping[str, Nota]  # nombre del curso → nota
    presupuesto_mensual_soles: int
    preferencia: str
    preocupacion: str


@dataclass(slots=True)
class Perfil:
    """Lo que se sabe del estudiante. Nunca guarda texto libre."""

    etiquetas: set[str] = field(default_factory=set)
    areas: set[str] = field(default_factory=set)
    notas: dict[str, Nota] = field(default_factory=dict)  # "No sé" no se guarda
    presupuesto_soles: int | None = None
    presupuesto_codigo: str | None = None
    ambicion: Ambicion | None = None
    preocupaciones: set[str] = field(default_factory=set)  # códigos de S3_preocupacion
    dificultades: set[str] = field(default_factory=set)  # códigos de S2_dificultad
    hipotesis_id: str | None = None
    hipotesis_estado: EstadoHipotesis | None = None
    edad: int | None = None  # solo en la demo
    grado: str | None = None  # solo en la demo


@dataclass(frozen=True, slots=True)
class Extraccion:
    """Salida del extractor (reglas o IA)."""

    etiquetas: tuple[str, ...] = ()
    carrera_id: str | None = None
    riesgo: NivelRiesgo = "ninguno"
