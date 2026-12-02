"""Reglas del dominio, por tabla (plan-backend §12) y motor con P01–P10 (Fase 1).

Las fórmulas son las de docs/logica-orientacion.md §3.
"""

import pytest

from domain import explicaciones, motor, pesos
from domain.capacidad import capacidad
from domain.demo import (
    ambicion_desde_preferencia,
    perfil_desde_demo,
    preocupaciones_desde_texto,
)
from domain.economia import (
    estado_economico,
    presupuesto_desde_codigo,
    presupuesto_usado,
)
from domain.gustos import afinidad, extraer_por_reglas
from domain.modelos import Perfil
from domain.privacidad import enmascarar
from domain.viabilidad import ajuste_tiempo, viabilidad

PESOS_INICIALES = pesos.normalizar(pesos.puntos_iniciales(gusto_incierto=False))
IDS_DEMO = [f"P{numero:02d}" for numero in range(1, 11)]


@pytest.fixture(scope="module")
def perfiles(catalogo, sinonimos, vocabulario):
    """Los 10 perfiles de demo convertidos con las reglas de plan §7.1."""
    carreras = catalogo.carreras()
    resultado = {}
    for demo in catalogo.perfiles_demo():
        extraccion = extraer_por_reglas(
            "; ".join(demo.intereses), sinonimos, vocabulario, carreras
        )
        resultado[demo.id] = perfil_desde_demo(demo, extraccion.etiquetas)
    return resultado


# ---------- Dinero (§3.3) ----------


@pytest.mark.parametrize(
    ("carrera_id", "presupuesto", "esperado"),
    [
        ("C30", 800, "privada_alcanzable"),  # S/ 350–900: mínimo > 0 y ≤ P
        ("C30", 300, "sin_ruta_publica"),
        ("C27", 900, "privada_alcanzable"),  # S/ 0–900: máximo ≤ P
        ("C27", 800, "publica_o_beca"),
        ("C03", 800, "sin_ruta_publica"),  # S/ 900–2500
        ("C03", 900, "privada_alcanzable"),
    ],
)
def test_estado_economico(carreras, carrera_id, presupuesto, esperado):
    assert estado_economico(carreras[carrera_id], presupuesto) == esperado


@pytest.mark.parametrize(
    ("codigo", "presupuesto"),
    [
        ("hasta_700", 0),
        ("700_1200", 700),
        ("1200_1800", 1200),
        ("mas_1800", 1800),
        ("no_se", 0),
    ],
)
def test_presupuesto_usa_el_limite_bajo_del_rango(codigo, presupuesto):
    assert presupuesto_desde_codigo(codigo) == presupuesto


# ---------- Pesos (§3.6) ----------

DILEMAS = [("gusto", "capacidad"), ("gusto", "viabilidad"), ("capacidad", "viabilidad")]


@pytest.mark.parametrize(
    ("elecciones", "esperado"),
    [
        (
            ["igual", "igual", "igual"],
            {"gusto": 0.4, "capacidad": 0.3, "viabilidad": 0.3},
        ),
        (["a", "a", "igual"], {"gusto": 0.6, "capacidad": 0.2, "viabilidad": 0.2}),
    ],
)
def test_pesos_tras_los_dilemas(elecciones, esperado):
    puntos = pesos.puntos_iniciales(gusto_incierto=False)
    for (criterio_a, criterio_b), eleccion in zip(DILEMAS, elecciones, strict=True):
        puntos = pesos.aplicar_dilema(puntos, criterio_a, criterio_b, eleccion)
    assert pesos.normalizar(puntos) == pytest.approx(esperado)


def test_con_no_se_que_me_gusta_el_gusto_parte_en_1():
    assert pesos.puntos_iniciales(gusto_incierto=True) == {
        "gusto": 1,
        "capacidad": 1,
        "viabilidad": 1,
    }


# ---------- Capacidad, gustos y viabilidad (§3.2, §3.4, §3.7) ----------


@pytest.mark.parametrize(
    ("notas", "esperado"),
    [
        ({}, 0.5),  # sin notas: neutral
        ({"Comunicación": "AD"}, 0.5),  # curso que C01 no usa
        ({"Matemática": "AD", "Inglés": "A"}, 2.5 / 3),
        ({"Matemática": "C"}, 0.0),
    ],
)
def test_capacidad(carreras, notas, esperado):
    assert capacidad(carreras["C01"], notas) == pytest.approx(esperado)


@pytest.mark.parametrize(
    ("etiquetas", "areas", "esperado"),
    [
        (set(), set(), 0.0),
        ({"tecnologia"}, set(), 0.5),  # C01: tecnología; resolver problemas
        ({"tecnologia"}, {"Tecnología"}, 0.75),
        ({"tecnologia", "resolver_problemas"}, {"Tecnología"}, 1.0),  # tope 1
    ],
)
def test_afinidad(carreras, etiquetas, areas, esperado):
    assert afinidad(carreras["C01"], etiquetas, areas) == pytest.approx(esperado)


@pytest.mark.parametrize(
    ("ambicion", "valores"),
    [
        ("trabajar_pronto", {3: 1.0, 5: 0.3, 6: 0.1, 7: 0.1}),
        ("formarme_mas", {3: 0.5, 5: 1.0, 6: 1.0, 7: 1.0}),
        ("no_se", {3: 1.0, 5: 1.0, 6: 1.0, 7: 1.0}),
        (None, {3: 1.0, 5: 1.0, 6: 1.0, 7: 1.0}),
    ],
)
def test_ajuste_de_tiempo(ambicion, valores):
    assert {d: ajuste_tiempo(d, ambicion) for d in valores} == valores


def test_viabilidad_combina_dinero_y_tiempo(carreras):
    # C27 con P = 800 es pública o beca (E = 0,6) y dura 3 años (T = 1).
    assert viabilidad(carreras["C27"], 800, "trabajar_pronto") == pytest.approx(0.72)


# ---------- Extracción por reglas (§3.2 y plan §4.4) ----------


def test_extraer_traduce_palabras_comunes_a_etiquetas(sinonimos, vocabulario, catalogo):
    extraccion = extraer_por_reglas(
        "música; videos; varias cosas", sinonimos, vocabulario, catalogo.carreras()
    )
    assert set(extraccion.etiquetas) == {
        "creatividad",
        "medios",
        "contar_historias",
        "redes_sociales",
    }
    assert extraccion.riesgo == "ninguno"


def test_extraer_redes_sociales_no_suma_redes(sinonimos, vocabulario, catalogo):
    extraccion = extraer_por_reglas(
        "redes sociales", sinonimos, vocabulario, catalogo.carreras()
    )
    assert extraccion.etiquetas == ("redes_sociales",)


@pytest.mark.parametrize(
    ("texto", "carrera_id"),
    [
        ("Me gusta la Ingeniería Civil, o tal vez Arquitectura", "C07"),  # la primera
        ("quiero estudiar enfermeria tecnica", "C34"),  # el nombre más largo
        ("me gustan los animales", None),
    ],
)
def test_extraer_carrera_mencionada(
    sinonimos, vocabulario, catalogo, texto, carrera_id
):
    extraccion = extraer_por_reglas(texto, sinonimos, vocabulario, catalogo.carreras())
    assert extraccion.carrera_id == carrera_id


# ---------- Perfil de demo (plan §7.1) ----------


@pytest.mark.parametrize(
    ("preferencia", "ambicion"),
    [
        ("carrera corta para trabajar pronto", "trabajar_pronto"),
        ("programa técnico", "trabajar_pronto"),
        ("universidad pública", "formarme_mas"),
        ("todavía no sabe", "no_se"),
    ],
)
def test_ambicion_desde_preferencia(preferencia, ambicion):
    assert ambicion_desde_preferencia(preferencia) == ambicion


@pytest.mark.parametrize(
    ("preocupacion", "codigos"),
    [
        ("el costo de mudarse", {"costo", "ciudad"}),
        ("no poder pagar pensión", {"costo"}),
        ("la presión familiar por estudiar medicina", {"familia"}),
        ("elegir mal y perder dinero", {"equivocarme"}),
        ("que la universidad sea muy cara", {"costo"}),  # P01 (palabra completa)
        ("tengo buen carácter", set()),  # "cara" dentro de otra palabra no cuenta
    ],
)
def test_preocupaciones_desde_texto(preocupacion, codigos):
    assert preocupaciones_desde_texto(preocupacion) == codigos


# ---------- Motor con P01–P10 (criterio de "listo" de la Fase 1) ----------


@pytest.mark.parametrize("perfil_id", IDS_DEMO)
def test_motor_da_3_opciones_comparables(catalogo, vocabulario, perfiles, perfil_id):
    perfil = perfiles[perfil_id]
    eleccion = motor.seleccionar(catalogo.carreras(), perfil, PESOS_INICIALES)

    assert len({carrera.id for carrera in eleccion}) == 3
    for carrera in eleccion:
        assert carrera.origen_dato == "oficial_manantial"
        assert (
            estado_economico(carrera, presupuesto_usado(perfil)) != "sin_ruta_publica"
        )
        assert explicaciones.por_que_encaja_estudiante(carrera, perfil, vocabulario)
    if motor.hay_restriccion(perfil):
        assert {carrera.tipo for carrera in eleccion} == {
            "Programa técnico",
            "Carrera universitaria",
        }


def test_aviso_de_sede_solo_para_p04_y_p07(perfiles):
    con_aviso = {
        pid for pid, perfil in perfiles.items() if motor.necesita_aviso_sede(perfil)
    }
    assert con_aviso == {"P04", "P07"}


def test_fijada_entra_primero_y_excluida_sale(catalogo, perfiles):
    eleccion = motor.seleccionar(
        catalogo.carreras(),
        perfiles["P01"],
        PESOS_INICIALES,
        excluidas=["C27"],
        fijadas=["C36"],
    )
    ids = [carrera.id for carrera in eleccion]
    assert ids[0] == "C36"
    assert "C27" not in ids


def _perfil_con_hipotesis(estado):
    # Quiere Ciberseguridad (desde S/ 900, sin opción pública) con P = 700.
    return Perfil(
        etiquetas={"tecnologia", "programar"},
        notas={
            "Matemática": "A",
            "Inglés": "B",
            "Comunicación": "B",
            "Ciencia y Tecnología": "B",
        },
        presupuesto_soles=700,
        presupuesto_codigo="700_1200",
        ambicion="formarme_mas",
        hipotesis_id="C04",
        hipotesis_estado=estado,
    )


def test_hipotesis_confirmada_entra_primera_aunque_no_alcance(catalogo):
    perfil = _perfil_con_hipotesis("confirmada")
    eleccion = motor.seleccionar(catalogo.carreras(), perfil, PESOS_INICIALES)

    assert eleccion[0].id == "C04"
    assert estado_economico(eleccion[0], 700) == "sin_ruta_publica"
    assert len(eleccion) == 3


@pytest.mark.parametrize("estado", ["dudosa", "descartada", None])
def test_hipotesis_no_confirmada_sin_ruta_publica_no_entra(catalogo, estado):
    eleccion = motor.seleccionar(
        catalogo.carreras(), _perfil_con_hipotesis(estado), PESOS_INICIALES
    )
    assert "C04" not in [carrera.id for carrera in eleccion]


def test_hipotesis_excluida_en_s6_sale(catalogo):
    perfil = _perfil_con_hipotesis("confirmada")
    eleccion = motor.seleccionar(
        catalogo.carreras(), perfil, PESOS_INICIALES, excluidas=["C04"]
    )
    assert "C04" not in [carrera.id for carrera in eleccion]


def test_completitud(perfiles):
    assert motor.completitud(Perfil(), dilemas_completos=False) == 0
    # P01: gustos, notas, presupuesto, ambición y preocupación ("muy cara" → costo).
    assert motor.completitud(perfiles["P01"], dilemas_completos=False) == 83
    assert motor.completitud(perfiles["P01"], dilemas_completos=True) == 100


@pytest.mark.parametrize(
    ("afinidad_mejor", "ruta", "completitud", "esperado"),
    [
        (0.0, "directa", 100, True),
        (0.5, "corta", 100, True),
        (0.5, "directa", 50, True),
        (0.5, "directa", 67, False),
    ],
)
def test_primer_paso(afinidad_mejor, ruta, completitud, esperado):
    assert motor.es_primer_paso(afinidad_mejor, ruta, completitud) is esperado


# ---------- Explicaciones (plan §5.5) ----------


def test_por_que_y_afinidades_de_p01_en_c27(carreras, vocabulario, perfiles):
    perfil, carrera = perfiles["P01"], carreras["C27"]

    assert explicaciones.por_que_encaja_estudiante(carrera, perfil, vocabulario) == (
        "Coincide con lo que te gusta: programar y crear aplicaciones. "
        "Tus notas en Matemática (AD) te ayudan. Dura 3 años, como prefieres."
    )
    assert explicaciones.afinidades_detectadas(carrera, perfil, vocabulario) == [
        "programar",
        "crear aplicaciones",
        "Matemática (AD)",
    ]


def test_por_que_sin_motivo_usa_el_texto_de_primer_paso(carreras, vocabulario):
    perfil = Perfil(notas={"Matemática": "B"}, ambicion="no_se")
    texto = explicaciones.por_que_encaja_estudiante(
        carreras["C01"], perfil, vocabulario
    )
    assert texto == explicaciones.POR_QUE_SIN_MOTIVO


@pytest.mark.parametrize(
    ("carrera_id", "presupuesto", "texto"),
    [
        (
            "C27",
            900,
            (
                "Cabe en tu presupuesto estimado, incluso en privada (hasta S/ 900 al mes). "
                "También hay opción pública o con beca."
            ),
        ),
        (
            "C30",
            800,
            (
                "Hay opciones privadas desde S/ 350 al mes, dentro de tu presupuesto estimado. "
                "No tiene opción pública."
            ),
        ),
        (
            "C27",
            800,
            (
                "Hay opción pública o con beca (S/ 0, con examen de admisión); la privada "
                "llega a S/ 900 al mes, por encima de tu presupuesto estimado."
            ),
        ),
        (
            "C03",
            800,
            (
                "Hoy no entra en tu presupuesto estimado: la privada cuesta desde S/ 900 al "
                "mes y no tiene opción pública. Revisen becas o confírmenlo en familia."
            ),
        ),
    ],
)
def test_viabilidad_economica(carreras, carrera_id, presupuesto, texto):
    perfil = Perfil(presupuesto_soles=presupuesto)
    assert explicaciones.viabilidad_economica(carreras[carrera_id], perfil) == texto


def test_viabilidad_con_presupuesto_no_se(carreras):
    perfil = Perfil(presupuesto_soles=0, presupuesto_codigo="no_se")
    assert explicaciones.viabilidad_economica(carreras["C11"], perfil) == (
        "Con el presupuesto por confirmar: hay opción pública o con beca (S/ 0, con examen "
        "de admisión); la privada llega a S/ 4,500 al mes, por encima de tu presupuesto "
        "estimado."
    )


def test_resumen_para_la_familia(carreras):
    resumen = explicaciones.resumen_familia(
        carreras["C11"], Perfil(presupuesto_soles=800), avisos=["Aviso de sede."]
    )
    assert (
        resumen.inversion_estimada
        == "S/ 0 (público/beca) hasta S/ 4,500/mes referencial"
    )
    assert (
        resumen.requisitos == "Secundaria completa; examen de admisión muy competitivo"
    )
    assert resumen.salidas_laborales == (
        "Medicina general",
        "Especialidades",
        "Salud pública",
    )
    assert resumen.alerta_o_consejo == (
        "La opción pública depende del examen de admisión. Aviso de sede."
    )
    assert explicaciones.inversion_estimada(carreras["C30"]) == (
        "Desde S/ 350 hasta S/ 900/mes referencial"
    )


def test_mensaje_de_recomendacion_con_primer_paso():
    assert explicaciones.mensaje_recomendacion("Primer paso.") == (
        "Primer paso. Con lo que me contaste, estas 3 opciones del catálogo oficial "
        "encajan contigo:"
    )


# ---------- Privacidad (plan §9) ----------


@pytest.mark.parametrize(
    ("texto", "esperado"),
    [
        ("mi DNI es 12345678", "mi DNI es [dni]"),
        ("llámame al 987654321", "llámame al [telefono]"),
        ("o al 987 654 321 o 987-654-321", "o al [telefono] o [telefono]"),
        ("escríbeme a ana.perez@correo.com", "escríbeme a [correo]"),
        ("tengo 16 años y saqué 18", "tengo 16 años y saqué 18"),
    ],
)
def test_enmascarar(texto, esperado):
    assert enmascarar(texto) == esperado
