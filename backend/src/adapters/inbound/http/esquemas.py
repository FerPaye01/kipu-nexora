"""Contrato v0.2 en Pydantic (docs/api-contract.md).

Es la fuente de verdad: FastAPI publica `/openapi.json` y el frontend genera sus
tipos desde ahí. Todo lo que entra lleva `extra="forbid"`: un campo desconocido
(por ejemplo `dni`) responde 422.
"""

from __future__ import annotations

from typing import Annotated, Literal

from pydantic import UUID4, BaseModel, ConfigDict, Field, StringConstraints

Nota = Literal["AD", "A", "B", "C"]
NotaRespuesta = Literal["AD", "A", "B", "C", "no_se"]
Modo = Literal["solo", "familia_vivo", "familia_diferida"]
Grado = Literal["4.° de secundaria", "5.° de secundaria"]
CursoOficial = Literal[
    "Matemática",
    "Comunicación",
    "Ciencia y Tecnología",
    "Ciencias Sociales",
    "Inglés",
    "Arte y Cultura",
    "Educación para el Trabajo",
]
TipoPregunta = Literal[
    "opcion_unica",
    "opcion_multiple",
    "escala_5",
    "rango_presupuesto",
    "notas_cursos",
    "dilema",
    "texto_corto",
    "feedback",
    "swipe",
]
EstadoEconomico = Literal["privada_alcanzable", "publica_o_beca", "sin_ruta_publica"]
Codigo = Annotated[str, StringConstraints(pattern=r"^[a-z0-9_]{1,40}$")]
TextoCorto = Annotated[str, StringConstraints(max_length=40)]


class Entrada(BaseModel):
    model_config = ConfigDict(extra="forbid")


# ---------- Entrada ----------


class Respuesta(Entrada):
    pregunta_id: Annotated[
        str, StringConstraints(pattern=r"^(S[0-8]|R)_[a-z0-9_]{1,40}$")
    ]
    codigos: list[Codigo] = Field(default_factory=list, max_length=50)
    valor: dict[Codigo, NotaRespuesta] | None = Field(
        default=None, description="Solo para notas_cursos: código de curso → nota"
    )
    career_id: Annotated[str, StringConstraints(pattern=r"^[A-Z0-9]{1,10}$")] | None = (
        Field(default=None, description="Solo para feedback")
    )


class Perfil(Entrada):
    edad: int | None = Field(default=None, ge=13, le=19)
    grado: Grado | None = None
    intereses: list[TextoCorto] = Field(default_factory=list, max_length=10)
    fortalezas: list[TextoCorto] = Field(default_factory=list, max_length=10)
    notas: dict[CursoOficial, Nota] = Field(default_factory=dict)
    presupuesto_mensual_soles: int | None = Field(default=None, ge=0, le=10_000)
    preferencia: str = Field(default="", max_length=120)
    preocupacion: str = Field(default="", max_length=120)


class TurnoSolicitud(Entrada):
    session_id: UUID4 | None = None
    modo: Modo | None = Field(
        default=None, description="Solo se lee en el primer turno"
    )
    respuesta: Respuesta | None = None
    message: str | None = Field(
        default=None, min_length=1, max_length=500, description="No se guarda"
    )
    current_profile: Perfil | None = Field(
        default=None, description="Solo para la demo"
    )


class RetomarSolicitud(Entrada):
    codigo_retorno: Annotated[str, StringConstraints(pattern=r"^[A-HJ-NP-Z2-9]{6}$")]


# ---------- Salida ----------


class Opcion(BaseModel):
    codigo: str
    etiqueta: str
    descripcion: str | None = None
    requiere_carrera: bool = Field(
        default=False,
        description="true si la opción necesita career_id (solo en feedback, salvo continuar)",
    )


class Pregunta(BaseModel):
    id: str
    tipo: TipoPregunta
    texto: str
    ayuda: str | None = None
    opciones: list[Opcion]
    min_selecciones: int = Field(ge=0)
    max_selecciones: int = Field(ge=0)
    permite_saltar: bool
    permite_texto: bool


class ResumenFamilia(BaseModel):
    inversion_estimada: str
    requisitos: str
    salidas_laborales: list[str]
    alerta_o_consejo: str


class Recomendacion(BaseModel):
    career_id: str
    nombre: str
    tipo: str
    area: str
    duracion_anios: int
    pension_min_soles: int
    pension_max_soles: int
    origen_dato: Literal["oficial_manantial", "ampliado_kipu"]
    estado_economico: EstadoEconomico
    viabilidad_economica: str
    afinidades_detectadas: list[str]
    por_que_encaja_estudiante: str
    resumen_familia: ResumenFamilia


class LineaAyuda(BaseModel):
    nombre: str
    descripcion: str


class Aviso(BaseModel):
    tipo: Literal["riesgo"] = "riesgo"
    texto: str
    lineas: list[LineaAyuda]


class TurnoRespuesta(BaseModel):
    session_id: UUID4
    status: Literal["questioning", "ready"]
    estado: Literal["S0", "S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8"]
    profile_completeness: int = Field(ge=0, le=100)
    updated_profile: Perfil
    agent_message: str
    pregunta: Pregunta | None
    quick_replies: list[str]
    recommendations: list[Recomendacion]
    family_comparison_note: str | None
    aviso: Aviso | None
    codigo_retorno: str | None


class PerfilDemo(BaseModel):
    id: str
    edad: int
    grado: str
    ciudad: str
    intereses: list[str]
    fortalezas: list[str]
    notas: dict[str, Nota]
    presupuesto_mensual_soles: int
    preferencia: str
    preocupacion: str


class Salud(BaseModel):
    estado: Literal["ok"]
    contrato: str
    carreras: int
    banco: str
    proveedor_ia: str


class ErrorDetalle(BaseModel):
    codigo: str
    mensaje: str
    detalle: dict[str, object] = Field(default_factory=dict)


class ErrorRespuesta(BaseModel):
    error: ErrorDetalle


class DetalleDesfasada(BaseModel):
    pregunta_pendiente: str | None
    turno: TurnoRespuesta | None = Field(
        default=None,
        description="El turno vigente completo, para resincronizar la interfaz",
    )


class ErrorDesfasadaDetalle(BaseModel):
    codigo: Literal["pregunta_desfasada"]
    mensaje: str
    detalle: DetalleDesfasada


class ErrorDesfasada(BaseModel):
    """409: se respondió una pregunta que no es la pendiente."""

    error: ErrorDesfasadaDetalle
