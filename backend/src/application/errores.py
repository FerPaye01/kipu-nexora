"""Errores de negocio con su código HTTP (contrato v0.2, "Errores")."""

from __future__ import annotations

from collections.abc import Mapping


class ErrorDeAplicacion(Exception):
    http = 400
    codigo = "error"
    mensaje = "No pudimos procesar tu solicitud."

    def __init__(self, detalle: Mapping[str, object] | None = None) -> None:
        super().__init__(self.mensaje)
        self.detalle = dict(detalle or {})


class SesionNoEncontrada(ErrorDeAplicacion):
    http = 404
    codigo = "sesion_no_encontrada"
    mensaje = "No encontramos tu sesión; puede que haya vencido. Empecemos de nuevo."


class CodigoNoEncontrado(ErrorDeAplicacion):
    http = 404
    codigo = "codigo_no_encontrado"
    mensaje = "Ese código no existe o ya venció."


class DemasiadasSolicitudes(ErrorDeAplicacion):
    http = 429
    codigo = "demasiadas_solicitudes"
    mensaje = "Vas muy rápido. Espera un momento e intenta de nuevo."


class TurnoVacio(ErrorDeAplicacion):
    http = 422
    codigo = "validacion"
    mensaje = "Envía una respuesta, un mensaje o un perfil."
