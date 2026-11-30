"""Carga del catálogo y validación de arranque (plan-backend §4 y §6.2)."""

import pytest

from adapters.outbound.catalogo_csv import (
    CatalogoCSV,
    CatalogoInvalido,
    cargar_sinonimos,
)
from config import BACKEND_DIR

CARRERAS = BACKEND_DIR / "data" / "manantial-carreras.csv"
PERFILES = BACKEND_DIR / "data" / "manantial-perfiles.csv"


def test_catalogo_oficial(catalogo):
    carreras = catalogo.carreras()

    assert len(carreras) == 40
    assert sum(c.tipo == "Carrera universitaria" for c in carreras) == 26
    assert sum(c.tipo == "Programa técnico" for c in carreras) == 14
    assert len({c.area for c in carreras}) == 8
    assert {c.duracion_anios for c in carreras} == {3, 5, 6, 7}
    assert {c.origen_dato for c in carreras} == {"oficial_manantial"}
    assert len(catalogo.vocabulario()) == 49
    assert (
        catalogo.vocabulario()["trabajo_manual_de_precision"]
        == "trabajo manual de precisión"
    )
    assert len(catalogo.cursos()) == 7
    assert catalogo.cursos()["matematica"] == "Matemática"
    assert [p.id for p in catalogo.perfiles_demo()] == [
        f"P{n:02d}" for n in range(1, 11)
    ]


def test_sinonimos_validos_contra_el_vocabulario(sinonimos):
    assert len(sinonimos) == 48
    assert sinonimos["paginas web"] == ("programar", "diseno")


def _copiar_catalogo(tmp_path, cambiar):
    """Copia el catálogo oficial aplicando `cambiar` al texto."""
    ruta = tmp_path / "carreras.csv"
    ruta.write_text(
        cambiar(CARRERAS.read_text(encoding="utf-8-sig")), encoding="utf-8-sig"
    )
    return ruta


@pytest.mark.parametrize(
    ("cambiar", "mensaje"),
    [
        (lambda t: t.replace(",requisitos,", ",", 1), "faltan las columnas requisitos"),
        (
            lambda t: t.replace("Tecnología,5,0,2200", "Tecnología,cinco,0,2200", 1),
            "entero",
        ),
        (
            lambda t: t.replace("Tecnología,5,0,2200", "Tecnología,5,3000,2200", 1),
            "supera",
        ),
        (
            lambda t: t.replace("Tecnología,5,0,2200", "Tecnología,4,0,2200", 1),
            "4 años",
        ),
        (lambda t: t.replace("C02,", "C01,", 1), "ids repetidos: C01"),
    ],
)
def test_catalogo_con_errores_no_arranca(tmp_path, cambiar, mensaje):
    with pytest.raises(CatalogoInvalido, match=mensaje):
        CatalogoCSV(_copiar_catalogo(tmp_path, cambiar), PERFILES)


def test_catalogo_ampliado_lleva_su_origen(tmp_path):
    cabecera, primera = CARRERAS.read_text(encoding="utf-8-sig").splitlines()[:2]
    ampliado = tmp_path / "carreras-ampliadas.csv"
    ampliado.write_text(
        f"{cabecera}\n{primera.replace('C01,', 'K01,', 1)}\n", encoding="utf-8-sig"
    )

    carreras = CatalogoCSV(CARRERAS, PERFILES, ampliado).carreras()

    assert len(carreras) == 41
    assert carreras[-1].id == "K01"
    assert carreras[-1].origen_dato == "ampliado_kipu"


def test_sinonimo_con_etiqueta_desconocida_no_arranca(tmp_path, vocabulario):
    ruta = tmp_path / "sinonimos.yaml"
    ruta.write_text("guitarra: [musica]\n", encoding="utf-8")
    with pytest.raises(CatalogoInvalido, match="fuera del vocabulario"):
        cargar_sinonimos(ruta, vocabulario)
