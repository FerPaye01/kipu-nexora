"""Entidades y tipos del dominio (docs/plan-backend.md, §5.1).

Python puro: sin FastAPI, sin acceso a archivos y sin red.
"""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any, Literal
from uuid import UUID, uuid4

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


# ---------- Banco de preguntas (banco-preguntas.yaml, plan §6.3) ----------

TIPOS_PREGUNTA = frozenset(
    {
        "opcion_unica",
        "opcion_multiple",
        "escala_5",
        "rango_presupuesto",
        "notas_cursos",
        "dilema",
        "texto_corto",
        "feedback",
        "swipe",
    }
)
RUTAS = frozenset({"exploracion", "informacion", "directa", "conflicto", "corta"})


@dataclass(frozen=True, slots=True)
class Opcion:
    codigo: str
    etiqueta: str
    descripcion: str | None = None
    efectos: Mapping[str, Any] = field(default_factory=dict)
    requiere_carrera: bool = True  # solo cuenta en preguntas `feedback`


@dataclass(frozen=True, slots=True)
class Pregunta:
    id: str
    estado: str
    tipo: str
    texto: str
    opciones: tuple[Opcion, ...] = ()
    ayuda: str | None = None
    min_selecciones: int = 1
    max_selecciones: int = 1
    permite_saltar: bool = False
    permite_texto: bool = False
    alimenta: str | None = None
    criterios: Mapping[str, str] = field(default_factory=dict)  # solo en `dilema`
    marcadores: tuple[str, ...] = ()
    efectos_si_salta: Mapping[str, Any] = field(default_factory=dict)

    def opcion(self, codigo: str) -> Opcion | None:
        return next((o for o in self.opciones if o.codigo == codigo), None)


@dataclass(frozen=True, slots=True)
class Regla:
    condicion: str
    accion: str
    pregunta: str
    ancla: str | None = None


@dataclass(frozen=True, slots=True)
class Rutas:
    inicio: tuple[str, ...]
    prioridad: tuple[str, ...]
    por_defecto: str
    planes: Mapping[str, tuple[str, ...]]
    reglas: tuple[Regla, ...]
    dilemas: tuple[str, ...]
    rutas_sin_dilemas: frozenset[str]
    feedback: str
    medicion_final: tuple[str, ...]
    compartir: str
    dilemas_familia: tuple[str, ...]
    cierre: str


@dataclass(frozen=True, slots=True)
class LineaAyuda:
    nombre: str
    descripcion: str


@dataclass(frozen=True, slots=True)
class Avisos:
    riesgo_texto: str
    riesgo_lineas: tuple[LineaAyuda, ...]
    sede: str
    primer_paso: str
    codigo_retorno: str  # con {codigo} y {dias}


@dataclass(frozen=True, slots=True)
class Banco:
    version: str
    preguntas: Mapping[str, Pregunta]
    rutas: Rutas
    avisos: Avisos


# ---------- Turnos y sesión (plan §5.1 y §5.3) ----------


@dataclass(frozen=True, slots=True)
class Respuesta:
    """Respuesta del estudiante a la pregunta pendiente. Solo códigos, nunca texto libre."""

    pregunta_id: str
    codigos: tuple[str, ...] = ()
    valor: Mapping[str, str] | None = None  # solo en `notas_cursos`
    career_id: str | None = None  # solo en `feedback`


@dataclass(slots=True)
class Sesion:
    id: UUID = field(default_factory=uuid4)
    version: int = 0
    modo: str | None = None  # solo | familia_vivo | familia_diferida
    cola: list[str] = field(default_factory=list)  # la primera es la pregunta actual
    ruta: str | None = None
    banderas: set[str] = field(default_factory=set)
    reglas_aplicadas: set[int] = field(default_factory=set)  # índice en rutas.reglas
    respondidas: list[str] = field(default_factory=list)
    perfil: Perfil = field(default_factory=Perfil)
    puntos: dict[Criterio, int] | None = None
    puntos_familia: dict[Criterio, int] | None = None
    excluidas: set[str] = field(default_factory=set)
    fijadas: list[str] = field(default_factory=list)
    recomendaciones: list[str] = field(default_factory=list)
    nota_familia: str | None = None
    familia: str | None = None  # respuesta de S7_compartir
    cierre: str | None = None  # respuesta de S8_siguiente_paso
    medicion: dict[str, int] = field(default_factory=dict)
    pausa: list[str] | None = None
    riesgo_preguntado: bool = False
    codigo_retorno: str | None = None
    vence_en: datetime | None = None
    estado_actual: str = "S0"
    pregunta_enviada_en: datetime | None = None
    creada_en: datetime | None = None
    actualizada_en: datetime | None = None


TipoEvento = Literal[
    "respuesta", "salto", "texto", "feedback", "recomendacion", "perfil_demo"
]
Latencia = Literal["<5s", "5-15s", "15-60s", ">60s"]


@dataclass(frozen=True, slots=True)
class EventoAnonimo:
    """Registro anónimo (plan §5.1). Sin texto, IP ni datos del navegador."""

    session_id: UUID
    momento: datetime  # UTC, truncado al minuto
    version_banco: str
    estado: str
    pregunta_id: str
    tipo: TipoEvento
    codigos: tuple[str, ...] = ()
    latencia: Latencia | None = None
    ruta: str | None = None
    num_etiquetas: int | None = None  # solo para `texto`
