"""Validación de arranque del banco (plan-backend §6.3) y código de retorno."""

import pytest

from adapters.outbound.banco_yaml import BancoInvalido, cargar_banco
from config import BACKEND_DIR
from domain import explicaciones
from domain.codigos import ALFABETO, es_codigo_valido, nuevo_codigo
from domain.modelos import Perfil

BANCO = BACKEND_DIR / "data" / "banco-preguntas.yaml"


def test_banco_v1_es_valido(banco):
    assert banco.version == "1.0"
    assert len(banco.preguntas) == 31
    assert banco.preguntas["S6_feedback"].opcion("continuar").requiere_carrera is False
    assert banco.preguntas["S6_feedback"].opcion("muy_cara").requiere_carrera is True


@pytest.mark.parametrize(
    ("cambiar", "mensaje"),
    [
        (lambda t: t.replace("id: S1_certeza", "id: S1_confianza", 1), "repetidos"),
        (lambda t: t.replace("tipo: swipe", "tipo: carrusel", 1), "tipo desconocido"),
        (
            lambda t: t.replace('{codigo: "datos",', '{codigo: "bailar",', 1),
            "fuera del catálogo",
        ),
        (lambda t: t.replace("[S3_dia_ideal, ", "[", 1), "ninguna ruta usa"),
    ],
)
def test_banco_con_errores_no_arranca(tmp_path, catalogo, cambiar, mensaje):
    texto = BANCO.read_text(encoding="utf-8")
    cambiado = cambiar(texto)
    assert cambiado != texto, "el cambio de prueba no aplicó"
    ruta = tmp_path / "banco.yaml"
    ruta.write_text(cambiado, encoding="utf-8")
    with pytest.raises(BancoInvalido, match=mensaje):
        cargar_banco(ruta, catalogo)


def test_codigo_de_retorno():
    codigos = {nuevo_codigo() for _ in range(200)}
    assert all(len(c) == 6 and set(c) <= set(ALFABETO) for c in codigos)
    assert len(codigos) > 190  # aleatorio de verdad
    assert not es_codigo_valido("K7M2Q0")  # 0 no está en el alfabeto


def test_porque_con_area_elegida(carreras, vocabulario):
    perfil = Perfil(
        areas={"Salud"}, notas={"Ciencia y Tecnología": "B"}, ambicion="no_se"
    )
    assert explicaciones.por_que_encaja_estudiante(
        carreras["C12"], perfil, vocabulario
    ) == ("Es del área que elegiste: Salud.")
