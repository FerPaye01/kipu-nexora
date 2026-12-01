# Plan del backend NEXORA v1

> **Para quién:** Claude Code (o cualquier persona) que va a implementar el backend. Léelo completo antes de escribir código.
>
> **Fuentes de verdad:** reglas y fórmulas → [`logica-orientacion.md`](logica-orientacion.md) §3–§7 · contrato → [`api-contract.md`](api-contract.md) · preguntas → [`backend/data/banco-preguntas.yaml`](../backend/data/banco-preguntas.yaml) · decisiones → [`adr/`](adr/) · reglas del repo → [`CLAUDE.md`](../CLAUDE.md). Si este plan contradice a una de ellas, manda la fuente y se corrige el plan.

## Cómo usar este plan con Claude Code

- Implementa **por fases, en orden** (sección 13). Cada fase termina con sus pruebas en verde y un commit.
- No inventes reglas ni datos. Si algo no está aquí ni en las fuentes, pregunta.
- Prompt sugerido para cada fase:

```text
Lee CLAUDE.md y docs/plan-backend.md. Implementa la Fase N completa: todos los archivos
de esa fase, con el código completo y sus pruebas. Sigue las reglas y fórmulas de
docs/logica-orientacion.md y el contrato de docs/api-contract.md. No inventes reglas
ni datos; si falta algo, pregúntame. Al terminar, corre pytest y muéstrame el resultado.
```

## 1. Qué construimos

Una API FastAPI que guía a un estudiante de 4.º o 5.º de secundaria por el flujo S0–S8 y termina con **al menos 3 carreras comparables**, cada una con su porqué.

| Pieza | Qué hace |
|---|---|
| Máquina de flujo | Decide la siguiente pregunta con el banco YAML y la ruta del estudiante |
| Motor | Calcula puntajes y elige las 3 opciones con reglas fijas (sin IA) |
| IA acotada | Extrae etiquetas, carrera mencionada y nivel de riesgo; reformula textos. Si falla, responden reglas |
| Protocolo de riesgo | Detecta presión o crisis y muestra las líneas de ayuda |
| Sesiones | Anónimas, en memoria, con código de retorno de 6 caracteres |
| Registro anónimo | Guarda respuestas como códigos para mejorar las preguntas |
| Demo | Los perfiles `P01`–`P10` saltan directo a la recomendación |

**Hecho (v1)** cuando:
- los 4 endpoints cumplen el contrato v0.2 y `/openapi.json` se genera solo;
- las pruebas de la sección 12 pasan con `LLM_PROVIDER=reglas` (sin internet);
- con una clave de Gemini, un turno real funciona; si se corta la red, el turno sigue con texto base;
- `iniciar-backend.bat` levanta todo en Windows desde cero;
- ningún texto libre, nombre, IP ni dato personal se guarda.

## 2. Stack

| Paquete | Uso |
|---|---|
| Python 3.12 | Lenguaje |
| `fastapi`, `uvicorn[standard]` | API y servidor |
| `pydantic` v2, `pydantic-settings` | Esquemas, validación y configuración |
| `pyyaml` | Banco de preguntas y listas de datos |
| `httpx` | Cliente de OpenRouter y pruebas |
| `google-genai` | Cliente de Gemini |
| `pytest`, `ruff` (desarrollo) | Pruebas y estilo |

Sin LangGraph (ADR 0005). Sin base de datos obligatoria: Supabase es opcional (Fase 6).

## 3. Estructura de carpetas

```text
backend/
├── requirements.txt            # dependencias de ejecución
├── requirements-dev.txt        # -r requirements.txt + pytest, ruff
├── pytest.ini                  # pythonpath = src ; testpaths = tests
├── .env.example                # sección 10
├── data/
│   ├── manantial-carreras.csv  # oficial (no editar)
│   ├── manantial-perfiles.csv  # oficial (no editar)
│   ├── banco-preguntas.yaml    # 30 preguntas, rutas y avisos (ya existe)
│   ├── sinonimos-gustos.yaml   # Fase 1 (contenido inicial en §4.4)
│   ├── riesgo-palabras.yaml    # Fase 4 (contenido inicial en §4.5)
│   └── crudo/                  # entradas del ETL (ADR 0004); la API no la lee
├── scripts/
│   ├── iniciar-backend.bat     # Windows: venv + dependencias + .env + servidor
│   ├── iniciar-backend.sh      # Mac/Linux: lo mismo
│   ├── probar-backend.bat      # corre pytest
│   ├── validar_banco.py        # valida el banco contra el catálogo (ya existe)
│   └── exportar_openapi.py     # escribe docs/openapi.json para el frontend
├── var/                        # registro de eventos (en .gitignore)
├── src/
│   ├── main.py                 # create_app(): arma adaptadores según config
│   ├── config.py               # Settings (pydantic-settings)
│   ├── domain/
│   │   ├── modelos.py          # entidades y tipos (§5.1)
│   │   ├── catalogo.py         # slug(), vocabulario, cursos
│   │   ├── economia.py         # presupuesto, estado económico, valor E
│   │   ├── capacidad.py        # C
│   │   ├── gustos.py           # G y extracción por sinónimos
│   │   ├── viabilidad.py       # T y V
│   │   ├── pesos.py            # puntos y normalización
│   │   ├── motor.py            # puntaje, selección, primer paso, avisos
│   │   ├── retroalimentacion.py# acciones de S6
│   │   ├── familia.py          # zona de acuerdo y nota comparativa
│   │   ├── explicaciones.py    # plantillas de textos
│   │   ├── flujo.py            # máquina de estados (§5.3)
│   │   ├── riesgo.py           # detector por palabras
│   │   ├── privacidad.py       # máscara de DNI, teléfonos y correos
│   │   ├── codigos.py          # código de retorno
│   │   └── puertos.py          # interfaces (§6.1)
│   ├── application/
│   │   ├── servicio_orientacion.py  # turno, retomar, perfiles (§7)
│   │   └── errores.py          # errores de negocio con su código HTTP
│   └── adapters/
│       ├── inbound/http/
│       │   ├── esquemas.py     # contrato v0.2 en Pydantic
│       │   ├── rutas.py        # APIRouter /api/v1
│       │   ├── mapeo.py        # dominio → esquemas
│       │   ├── errores.py      # formato único de error
│       │   └── limites.py      # límites por minuto y tamaño del cuerpo
│       └── outbound/
│           ├── catalogo_csv.py
│           ├── banco_yaml.py
│           ├── sesiones_memoria.py
│           ├── eventos_jsonl.py
│           ├── ia_reglas.py    # sin IA externa; también es el respaldo
│           ├── ia_gemini.py
│           ├── ia_openrouter.py
│           └── sesiones_supabase.py   # opcional (Fase 6)
└── tests/
    ├── conftest.py
    ├── test_reglas.py
    ├── test_flujos.py
    ├── test_rubrica_perfiles.py
    ├── test_contrato.py
    └── test_riesgo.py
```

Se arranca con `uvicorn main:app --app-dir src`. Esta estructura reemplaza el árbol provisional de `backend/README.md` (actualizarlo en la Fase 5).

## 4. Datos de entrada

### 4.1 Catálogo (`manantial-carreras.csv`)
- UTF-8 con BOM: leer con `encoding="utf-8-sig"`.
- Columnas: `id, nombre, tipo, area, duracion_anios, pension_mensual_min_soles_ref, pension_mensual_max_soles_ref, requisitos, cursos_relacionados, intereses_afines, salidas_laborales`.
- Las listas dentro de una celda van separadas por `;`.
- 40 carreras · 8 áreas · tipos `Carrera universitaria` (26) y `Programa técnico` (14) · duraciones 3, 5, 6 y 7.
- `origen_dato = "oficial_manantial"`. Si existe `carreras-ampliadas.csv` (opcional), sus filas llevan `ampliado_kipu`.

### 4.2 Perfiles de demo (`manantial-perfiles.csv`)
- Columnas: `id, edad, grado, ciudad, intereses, fortalezas, nota_<Curso> ×7, presupuesto_mensual_soles, preferencia, preocupacion`.
- Son ficticios y oficiales: se devuelven tal cual en `GET /profiles`.

### 4.3 Vocabulario y cursos
- `slug(texto)`: minúsculas, sin tildes (NFKD), todo lo que no sea letra o número pasa a `_`, sin `_` en los extremos. Ej.: `trabajo manual de precisión` → `trabajo_manual_de_precision`.
- Vocabulario = slugs únicos de `intereses_afines` (49). Se guarda `slug → texto original` para mostrar.
- Cursos = los 7 de `cursos_relacionados`, con `slug → nombre` (`matematica → Matemática`).

### 4.4 Sinónimos de gustos (`sinonimos-gustos.yaml`, Fase 1)
Traducción mínima de palabras comunes a etiquetas. La usa `ia_reglas` y es el respaldo cuando la IA falla. Formato `palabra: [etiquetas]`; se compara en texto normalizado (minúsculas, sin tildes). Contenido inicial:

```yaml
videojuegos: [programar, crear_aplicaciones, tecnologia]
juegos: [programar, crear_aplicaciones]
computadora: [tecnologia]
celular: [tecnologia]
apps: [crear_aplicaciones, programar]
paginas web: [programar, diseno]
musica: [creatividad]          # no hay carreras de música en el catálogo
videos: [medios, contar_historias, redes_sociales]
tiktok: [redes_sociales, medios]
youtube: [medios, contar_historias]
dibujar: [dibujar, creatividad, diseno]
pintar: [dibujar, creatividad]
arte: [creatividad, diseno]
futbol: [deporte]
deporte: [deporte]
animales: [naturaleza]
plantas: [naturaleza, medio_ambiente]
medicina: [salud, ayudar_a_personas]
doctor: [salud, ayudar_a_personas]
hospital: [salud]
cocinar: [cocinar, alimentacion]
comida: [cocinar, alimentacion]
matematica: [numeros, analizar]
numeros: [numeros]
autos: [autos, maquinas]
carros: [autos, maquinas]
motos: [autos, maquinas]
construir: [construccion, armar_cosas]
edificios: [construccion]
robots: [robotica]
vender: [negocios]
negocio: [negocios, emprender]
empresa: [negocios, emprender]
ingles: [idiomas]
idiomas: [idiomas]
viajar: [viajar]
leer: [leer]
escribir: [contar_historias, leer]
ayudar: [ayudar_a_personas]
ensenar: [ensenar]
profesor: [ensenar]
leyes: [justicia, debatir]
abogado: [justicia, debatir]
hackear: [seguridad_digital]
estadistica: [datos, analizar]
electricidad: [circuitos, instalaciones]
organizar: [organizar]
psicologia: [escuchar, ayudar_a_personas]
```

Al arrancar, validar que todas las etiquetas existan en el vocabulario.

### 4.5 Palabras de riesgo (`riesgo-palabras.yaml`, Fase 4)
Lista inicial, **a revisar por el equipo**. Se busca como subcadena en texto normalizado.

```yaml
explicito:
  - quiero morir
  - me quiero morir
  - no quiero vivir
  - matarme
  - me voy a matar
  - quitarme la vida
  - suicid
  - hacerme dano
  - me hago dano
  - cortarme
  - me corto
  - me pegan
  - me pega
  - me golpean
  - me golpea
  - abusan de mi
  - abuso
  - me tocan
  - me violaron
  - me amenazan
ambiguo:
  - me obligan
  - me presionan
  - me dicen que debo
  - tengo que estudiar lo que
  - no me dejan
  - mis papas quieren que
  - si no estudio
  - me botan
  - me castigan
```

## 5. Dominio (`src/domain`)

El dominio no importa FastAPI, httpx ni nada de infraestructura. Todo lo de esta sección es Python puro y se prueba sin red.

### 5.1 Modelos

**`Carrera`** (inmutable): `id`, `nombre`, `tipo`, `area`, `duracion_anios: int`, `pension_min: int`, `pension_max: int`, `requisitos: list[str]`, `cursos: list[str]` (nombres), `etiquetas: list[str]` (slugs), `salidas_laborales: list[str]`, `origen_dato`.

**`Perfil`** (lo que se sabe del estudiante; **nunca texto libre**):

| Campo | Tipo |
|---|---|
| `etiquetas` | `set[str]` (slugs) |
| `areas` | `set[str]` (nombres de área del catálogo) |
| `notas` | `dict[str, Literal["AD","A","B","C"]]` (nombre del curso; "No sé" no se guarda) |
| `presupuesto_soles` | `int \| None` |
| `presupuesto_codigo` | `str \| None` |
| `ambicion` | `"trabajar_pronto" \| "formarme_mas" \| "no_se" \| None` |
| `preocupaciones` | `set[str]` (códigos de `S3_preocupacion`) |
| `dificultades` | `set[str]` (códigos de `S2_dificultad`) |
| `hipotesis_id` | `str \| None` |
| `hipotesis_estado` | `"confirmada" \| "dudosa" \| "descartada" \| None` |
| `edad`, `grado` | solo en la demo |

**`Sesion`**:

| Campo | Para qué |
|---|---|
| `id: UUID`, `version: int` | Identidad y control de concurrencia |
| `modo` | `solo`, `familia_vivo`, `familia_diferida` o `None` |
| `cola: list[str]` | Preguntas pendientes; la primera es la actual |
| `ruta` | `exploracion`, `informacion`, `conflicto`, `directa` o `corta` |
| `banderas: set[str]`, `reglas_aplicadas: set[str]` | Efectos acumulados y reglas ya usadas |
| `perfil: Perfil` | Datos del estudiante |
| `puntos`, `puntos_familia` | `dict[criterio, int]` (criterios: `gusto`, `capacidad`, `viabilidad`) |
| `excluidas: set[str]`, `fijadas: list[str]` | Restricciones de S6 |
| `recomendaciones: list[str]` | Ids de las opciones mostradas |
| `medicion: dict[str, int]` | `certeza_pre`, `confianza_pre`, `certeza_post`, `confianza_post`, `conoces_mejor` |
| `pausa: list[str] \| None`, `riesgo_preguntado: bool` | Protocolo de riesgo |
| `codigo_retorno`, `vence_en` | Retomar |
| `estado_actual` | Último `S0`…`S8` mostrado |
| `pregunta_enviada_en`, `creada_en`, `actualizada_en` | Latencia y vencimiento |

**`EventoAnonimo`**: `session_id`, `momento` (UTC, truncado al minuto), `version_banco`, `estado`, `pregunta_id`, `tipo` (`respuesta`, `salto`, `texto`, `feedback`, `recomendacion`, `perfil_demo`), `codigos: list[str]`, `latencia` (`<5s`, `5-15s`, `15-60s`, `>60s`), `ruta`, `num_etiquetas` (solo para `texto`). **Sin texto, IP ni datos del navegador.**

**`Extraccion`** (salida de la IA): `etiquetas: list[str]`, `carrera_id: str | None`, `riesgo: "ninguno" | "ambiguo" | "explicito"`.

### 5.2 Funciones puras

Cada fórmula está en `logica-orientacion.md`; aquí va la firma esperada.

| Módulo | Función | Regla |
|---|---|---|
| `economia` | `presupuesto_desde_codigo(codigo) -> int` | §3.3: `hasta_700`→0, `700_1200`→700, `1200_1800`→1200, `mas_1800`→1800, `no_se`→0 |
| `economia` | `estado_economico(carrera, P) -> Estado` | §3.3, incluido el caso intermedio |
| `economia` | `valor_economico(estado) -> float` | 1,0 / 0,6 / 0 |
| `capacidad` | `capacidad(carrera, notas) -> float` | §3.4; 0,5 sin notas |
| `gustos` | `afinidad(carrera, etiquetas, areas) -> float` | §3.2 |
| `gustos` | `extraer_por_reglas(texto, sinonimos, vocabulario, carreras) -> Extraccion` | Sinónimos, slugs del vocabulario y nombres de carreras en texto normalizado; riesgo con §4.5 |
| `viabilidad` | `ajuste_tiempo(duracion, ambicion) -> float` | Tabla de §3.7 |
| `viabilidad` | `viabilidad(carrera, P, ambicion) -> float` | 0,7 × E + 0,3 × T |
| `pesos` | `puntos_iniciales(gusto_incierto: bool) -> dict` | §3.6 |
| `pesos` | `aplicar_dilema(puntos, criterio_a, criterio_b, eleccion) -> dict` | §3.6 |
| `pesos` | `normalizar(puntos) -> dict[str, float]` | Suma 1 |
| `motor` | `puntuar(carrera, perfil, pesos) -> float` | §3.7 |
| `motor` | `seleccionar(carreras, perfil, pesos, excluidas, fijadas) -> list[Carrera]` | §3.7, pasos 1–4 |
| `motor` | `es_primer_paso(...)`, `necesita_aviso_sede(...)` | §3.7, pasos 6–7 |
| `retroalimentacion` | `aplicar(accion, carrera, sesion) -> CambioExplicado` | §4.2 |
| `familia` | `zona_de_acuerdo(...)`, `nota_comparativa(...)` | §5.4 |
| `riesgo` | `detectar(texto, listas) -> NivelRiesgo` | §4.5 |
| `privacidad` | `enmascarar(texto) -> str` | §9 |
| `codigos` | `nuevo_codigo() -> str` | 6 caracteres de `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` con `secrets` |

### 5.3 Máquina de flujo (`flujo.py`)

El banco define las preguntas y la sección `rutas`. `flujo.py` implementa:

**Inicio.** `cola = rutas.inicio`. Si el primer turno trae `modo`, se quita `S0_modo` y se guarda el modo.

**Validar una respuesta** (antes de aplicarla):
1. `pregunta_id` debe ser `cola[0]`; si no → `PreguntaDesfasada` (409).
2. Códigos: todos en `opciones`; cantidad entre `min_selecciones` y `max_selecciones`, o `[]` si `permite_saltar`.
3. `notas_cursos`: claves en los slugs de los 7 cursos; valores en `AD`, `A`, `B`, `C`, `no_se`.
4. `feedback`: `career_id` obligatorio salvo en opciones con `requiere_carrera: false`, y debe estar entre las recomendaciones actuales.
5. `texto_corto`: se responde con `message`, o se salta con `respuesta` y `codigos: []`.

Valores por defecto del banco cuando faltan: `min_selecciones = max_selecciones = 1`, `permite_saltar = false`, `permite_texto = false`, `requiere_carrera = true`.

**Aplicar efectos** (claves de `efectos` en el banco):

| Clave | Efecto |
|---|---|
| `ruta` | Candidata a ruta; si hay varias, gana la primera según `rutas.prioridad`; sin candidatas, `rutas.por_defecto` |
| `banderas` | Se suman a `sesion.banderas` (`gusto_incierto` cambia los puntos iniciales) |
| `insertar` | Preguntas al frente de la cola |
| `modo`, `ambicion`, `hipotesis`, `familia`, `cierre` | Se guardan en la sesión o el perfil |
| `etiquetas`, `areas` | Se suman al perfil |
| `presupuesto_soles` | `perfil.presupuesto_soles` y `presupuesto_codigo` |
| `accion` | Acción de S6 (§4.2) |
| `riesgo`, `riesgo_accion` | Protocolo de riesgo (abajo) |

Además: en `swipe`, cada código elegido es una etiqueta; en `dilema`, `criterios` dice qué criterio gana con `a` y con `b`; en `escala_5`, el valor se guarda en `medicion` según el campo `alimenta`; en `texto_corto`, se aplica la `Extraccion` (etiquetas y, si hay, `hipotesis_id`).

**Avanzar.** Tras aplicar, se quita la pregunta de la cola y:
1. Al terminar `S2_dificultad`: se fija la ruta, se arma el plan de S3 (`rutas.planes[ruta]`) detrás de lo insertado (por ejemplo `R_presion`) y se evalúan las reglas.
2. Después de cada respuesta en S3 se evalúan las reglas de `rutas.reglas`, en orden y una sola vez cada una:

| Condición | Verdadera cuando |
|---|---|
| `bandera_dinero` | `"dinero"` está en las banderas |
| `directa_sin_hipotesis` | Ruta `directa` y no hay `hipotesis_id` |
| `hay_hipotesis` | Hay `hipotesis_id` y todavía no se preguntó la contraparte |
| `contradiccion_notas` | Hay hipótesis, ya se respondió `S3_notas` y el estudiante tiene C en algún curso de esa carrera |

| Acción | Qué hace |
|---|---|
| `mover_al_inicio` | Si la pregunta está en la cola, la pasa al frente |
| `insertar_al_inicio` | La pone al frente si no está ni fue respondida |
| `insertar_despues_de` | Cuando el `ancla` ya se respondió, la pone al frente |

3. Cola de S3 vacía → dilemas (`rutas.dilemas`), salvo rutas en `rutas_sin_dilemas`.
4. Dilemas listos → **S5**: se calculan las recomendaciones y la cola queda en `[S6_feedback]`.
5. `S6_feedback`: aplica la acción y se queda en S6, salvo `continuar`, que arma la cola de S7: `medicion_final` y, según el modo, `S7_compartir` (solo o sin modo), `dilemas_familia` (familia en vivo) o nada (familia diferida: se emite el código y sigue S8).
6. `S7_compartir`: `ahora` → modo familia en vivo y `dilemas_familia`; `despues` → código y S8; `no` → S8.
7. Dilemas de familia listos → recomendaciones por zona de acuerdo y nota comparativa → S8.
8. `S8_siguiente_paso`: `guardar_codigo` emite el código si no existe. Cualquier opción cierra: cola vacía, `pregunta = null`, recomendaciones visibles.

**Riesgo** (en cualquier turno con `message` y en `R_presion`):
- Explícito → `pausa = cola`, `cola = [R_continuar]` y la respuesta trae `aviso`. En `R_continuar`: `seguir` o `no_hablar` → se restaura la cola. `pausar` → también se restaura la cola, se emite el código y el mensaje dice "Está bien parar. Guarda tu código {codigo}; cuando quieras, seguimos donde te quedaste.". Así la respuesta sigue cumpliendo el contrato (la pregunta pausada queda pendiente).
- Ambiguo → si `riesgo_preguntado` es falso, `R_presion` va al frente y se marca como preguntado.
- `R_presion` con riesgo explícito (`me_gritan`) → igual que explícito.

**Estado y status de la respuesta.**
- `estado` = prefijo de la pregunta actual (`S0`…`S8`), que se guarda en `estado_actual`. Las preguntas `R_` responden con el último estado mostrado (`estado_actual`).
- `status = "ready"` si ya hay ≥ 3 recomendaciones (de S5 en adelante); si no, `"questioning"`. En `ready` puede llegar también una pregunta (S6, S7 o S8).

**Marcadores** (los llena el dominio antes de responder):
- `S3_contraparte`:
  - `carrera_nombre` y `duracion_anios` salen del catálogo.
  - `exigencia` sale del requisito más exigente, en este orden: "su examen de admisión es muy competitivo" · "pide examen de admisión y de aptitud" · "pide examen médico para las prácticas" · "tiene costo de instrumental" · "tiene costos de insumos y uniforme" · "algunas instituciones piden prueba de aptitud" · "pide examen de admisión" · "pide una evaluación de ingreso" · "pide secundaria completa".
  - `costo`: si el mínimo es 0, "hay opción pública o con beca y la privada llega a S/ {max} al mes"; si es mayor que 0, "no tiene opción pública y la privada cuesta desde S/ {min} al mes".
- `S3_coherencia_notas`: `carrera_nombre`, `curso` (el primero con C) y `nota`.
- Montos con separador de miles: `S/ 2,500`.

### 5.4 Familia

- Los puntos de la familia usan la misma regla de §3.6 (sin `gusto_incierto`).
- Puntaje del estudiante (S_e) y de la familia (S_f) para cada candidata.
- **Zona de acuerdo:** carreras que están en el top 8 de ambos. Se ordenan por (S_e + S_f) ÷ 2 y se aplican los pasos 3–4 de la selección. Si son menos de 3, se completa con el mejor promedio.
- **Nota comparativa** (`family_comparison_note`): con los pesos normalizados, los criterios con diferencia ≥ 0,15 se nombran como diferencias; el resto, como coincidencias. Nombres: gusto → "que le guste", capacidad → "que se le dé fácil", viabilidad → "el costo y el tiempo". Ejemplo: "Coinciden en que se le dé fácil. Para el estudiante pesa más que le guste; para la familia, el costo y el tiempo. Estas 3 opciones quedan bien para ambos."

### 5.5 Explicaciones (plantillas, sin IA)

- `por_que_encaja_estudiante` (≤ 300 caracteres, hasta 3 frases):
  1. Si hay etiquetas en común: "Coincide con lo que te gusta: {hasta 3 etiquetas}."
  2. Curso relacionado con mejor nota: si es AD o A, "Tus notas en {curso} ({nota}) te ayudan."; si es C, "Te pedirá esfuerzo en {curso}."
  3. Si la duración calza con la ambición: "Dura {d} años, como prefieres."
- `viabilidad_economica`:
  - Privada alcanzable con mínimo 0: "Cabe en tu presupuesto estimado, incluso en privada (hasta S/ {max} al mes). También hay opción pública o con beca."
  - Privada alcanzable con mínimo > 0: "Hay opciones privadas desde S/ {min} al mes, dentro de tu presupuesto estimado. No tiene opción pública."
  - Pública o beca: "Hay opción pública o con beca (S/ 0, con examen de admisión); la privada llega a S/ {max} al mes, por encima de tu presupuesto estimado."
  - Sin ruta pública: "Hoy no entra en tu presupuesto estimado: la privada cuesta desde S/ {min} al mes y no tiene opción pública. Revisen becas o confírmenlo en familia."
  - Si el presupuesto es "No sé", se antepone "Con el presupuesto por confirmar: ".
- `afinidades_detectadas`: etiquetas en común y "{curso} ({nota})" del mejor curso relacionado.
- `resumen_familia`:
  - `inversion_estimada`: "S/ 0 (público/beca) hasta S/ {max}/mes referencial", o "Desde S/ {min} hasta S/ {max}/mes referencial".
  - `requisitos` y `salidas_laborales`: tal cual del catálogo.
  - `alerta_o_consejo`: según el estado ("La opción pública depende del examen de admisión." · "Revisen becas antes de descartarla."), más el aviso de sede y el de primer paso cuando apliquen (textos en `avisos` del banco).
- `agent_message` en S5: "Con lo que me contaste, estas 3 opciones del catálogo oficial encajan contigo:" y, si aplica, el aviso de primer paso.
- Cambio en S6: "Quité {nombre} porque dijiste que {motivo}. Entra {nueva}, {razón corta}."

## 6. Puertos y adaptadores

### 6.1 Puertos (`domain/puertos.py`, con `typing.Protocol`)

```python
class CatalogoPort(Protocol):
    def carreras(self) -> list[Carrera]: ...
    def perfiles_demo(self) -> list[PerfilDemo]: ...

class AgenteIAPort(Protocol):
    async def extraer(self, texto: str) -> Extraccion: ...
    async def reformular(self, texto_base: str) -> str: ...

class SesionesPort(Protocol):
    async def obtener(self, id: UUID) -> Sesion | None: ...          # devuelve una copia
    async def obtener_por_codigo(self, codigo: str) -> Sesion | None: ...
    async def guardar(self, sesion: Sesion, version_esperada: int) -> None: ...  # ConflictoDeVersion si no coincide

class RegistroEventosPort(Protocol):
    async def registrar(self, evento: EventoAnonimo) -> None: ...
```

### 6.2 Catálogo CSV
Lee los dos CSV al arrancar (§4.1 y §4.2), arma vocabulario y cursos, y **falla al arrancar** si falta una columna, si un número no es entero o si `pension_min > pension_max`.

### 6.3 Banco YAML
Carga `banco-preguntas.yaml` y lo valida al arrancar. Si algo falla, la app no arranca y el mensaje dice qué pregunta está mal:
- ids únicos con patrón `^(S[0-8]|R)_[a-z0-9_]+$` y `estado` igual al prefijo;
- `tipo` en la lista del contrato (incluido `swipe`);
- códigos de texto, únicos por pregunta, con patrón `^[a-z0-9_]{1,40}$`;
- `texto` ≤ 300, `etiqueta` ≤ 80, `ayuda` y `descripcion` ≤ 160;
- `escala_5` con códigos `"1"`…`"5"`; `dilema` con `a`, `b`, `igual` y `criterios` válidos;
- etiquetas de `swipe` y de `efectos.etiquetas` dentro del vocabulario; `efectos.areas` dentro de las áreas; opciones de `notas_cursos` iguales a los 7 cursos;
- marcadores del texto iguales a los declarados en `marcadores`;
- todas las preguntas que nombra `rutas` existen, y toda pregunta se usa en alguna ruta.

El validador de referencia está en `backend/scripts/validar_banco.py` y el banco v1 pasa (30 preguntas). La Fase 2 convierte esas reglas en la validación de arranque y en una prueba.

### 6.4 Sesiones en memoria
- `dict[UUID, Sesion]` más un índice por código de retorno.
- `obtener` devuelve una **copia**: si el turno falla a la mitad, la sesión guardada no queda a medias.
- `guardar` compara `version`; si no coincide → `ConflictoDeVersion` (la aplicación responde 409); si coincide, guarda con `version + 1`.
- Vencimiento: `SESION_TTL_MINUTOS` sin actividad; con código emitido, `CODIGO_RETORNO_DIAS`. Se purga al acceder.
- En memoria todo se pierde al reiniciar. Basta para la demo; la persistencia es la Fase 6.

### 6.5 Registro de eventos (JSONL)
- Una línea JSON por evento en `EVENTOS_PATH` (`var/eventos.jsonl`), con un `asyncio.Lock` al escribir.
- Un evento por respuesta y uno por recomendación mostrada.
- No se registra nada del protocolo de riesgo.

### 6.6 IA

| Adaptador | Cuándo | Cómo |
|---|---|---|
| `ia_reglas` | `LLM_PROVIDER=reglas`, pruebas, y respaldo de los otros | `extraer` = `gustos.extraer_por_reglas`; `reformular` devuelve el texto base |
| `ia_gemini` | `LLM_PROVIDER=gemini` | SDK `google-genai`, salida estructurada con el esquema Pydantic según la documentación vigente del SDK; modelo en `GEMINI_MODEL` |
| `ia_openrouter` | `LLM_PROVIDER=openrouter` | `POST https://openrouter.ai/api/v1/chat/completions` con `response_format` de tipo `json_schema`; modelo en `OPENROUTER_MODEL` |

**Reglas comunes:**
- Cada llamada tiene un límite de `IA_TIMEOUT_SEGUNDOS` (`asyncio.wait_for`). Ante tiempo agotado, error o JSON inválido → respaldo con `ia_reglas`, sin propagar el error.
- Después de extraer: se quitan etiquetas fuera del vocabulario y `carrera_id` fuera del catálogo. El riesgo final es el mayor entre el de la IA y el de las palabras de §4.5.
- Reformulación: solo `pregunta.texto` y el saludo de `agent_message`, y solo si `IA_REFORMULAR=true`. Se descarta (y queda el texto base) si supera 300 caracteres, si trae llaves `{}` o si aparece algún número que no estaba en el texto base.
- La IA nunca toca `opciones`, códigos, recomendaciones ni porqués.

**Prompt de extracción** (sistema):

```text
Eres un extractor de datos para un orientador vocacional peruano. No conversas ni das consejos.
Lee el texto de un estudiante de secundaria y devuelve solo JSON con:
- "etiquetas": códigos de esta lista y de ninguna otra (máximo 6; lista vacía si no hay ninguno claro): {vocabulario}
- "carrera_id": el id si el estudiante nombra una de estas carreras; si no, null: {carreras}
- "riesgo": "explicito" si menciona querer morir, hacerse daño, violencia o abuso;
  "ambiguo" si menciona presión u obligación familiar sin violencia; si no, "ninguno".
Nunca copies nombres, lugares ni datos personales.
```

**Prompt de reformulación** (sistema):

```text
Reescribe la pregunta para un estudiante peruano de 15 a 17 años, en español claro y cercano, tuteando.
Máximo 2 frases cortas y 300 caracteres. No cambies el sentido ni agregues opciones, datos o cifras.
Sin emojis. Si aparece un término como «pensión» o «examen de admisión», explícalo en pocas palabras.
Devuelve solo JSON: {"texto": "..."}
```

### 6.7 Supabase (opcional, Fase 6)

```sql
create table sesiones (
  id uuid primary key,
  codigo_retorno text unique,
  datos jsonb not null,               -- Sesion serializada, sin texto libre
  version int not null default 0,
  actualizada_en timestamptz not null default now(),
  vence_en timestamptz not null
);

create table eventos (
  id bigint generated always as identity primary key,
  session_id uuid not null,
  momento timestamptz not null,
  version_banco text not null,
  estado text not null,
  pregunta_id text not null,
  tipo text not null,
  codigos text[] not null default '{}',
  latencia text,
  ruta text,
  num_etiquetas int
);

alter table sesiones enable row level security;
alter table eventos enable row level security;
-- Sin políticas: la clave pública no puede leer ni escribir.
-- Solo el backend, con la clave secreta guardada en .env, accede.
```

`guardar` hace `update ... where id = $1 and version = $2`; si no actualiza ninguna fila → `ConflictoDeVersion`.

## 7. Aplicación (`servicio_orientacion.py`)

`ServicioOrientacion` recibe los puertos y el banco. Guarda un `asyncio.Lock` por sesión: los turnos del mismo estudiante se atienden de a uno y los de estudiantes distintos van en paralelo.

**`turno(solicitud)`:**
1. Sin `session_id`: crear sesión. Con un id desconocido: si trae `respuesta` → `SesionNoEncontrada` (404); si trae `message` o `current_profile` → crear sesión con ese id (compatibilidad v0.1).
2. Tomar el candado de la sesión y leer una copia con su `version`.
3. Si hay `message`: enmascarar (§9), detectar riesgo por palabras, `ia.extraer` con respaldo, y combinar el riesgo. Explícito → pausa y aviso. Ambiguo → `R_presion`. Si la pregunta actual es `texto_corto`, el texto la responde; si no, sus etiquetas se suman al perfil y se repite la pregunta actual con "Gracias por contarme. Sigamos con esta pregunta.". El texto **no se guarda**.
4. Si hay `respuesta`: validar y aplicar (§5.3).
5. Si hay `current_profile` (demo): cargarlo al perfil (§7.1) y saltar a S5.
6. Armar la siguiente pregunta: llenar marcadores y reformular el texto si corresponde.
7. Registrar los eventos anónimos.
8. Guardar con `version_esperada`. Si hay conflicto → 409 con la pregunta vigente.
9. Devolver el resultado al adaptador HTTP.

**`retomar(codigo)`:** buscar por código (vencido o inexistente → `CodigoNoEncontrado`, 404) y devolver el estado actual con su pregunta pendiente. Si la familia todavía no respondió (modo familia diferida o "Sí, después" en `S7_compartir`), la cola pasa a ser los dilemas de familia.

**`perfiles()`:** los 10 perfiles de demo.

### 7.1 Perfil de demo (`current_profile`)
- `intereses` → etiquetas con `extraer_por_reglas` (o la IA, si está activa).
- `notas` → perfil; `presupuesto_mensual_soles` → P exacto.
- `preferencia` → ambición por palabras: "corta", "pronto", "rápido" o "técnic" → `trabajar_pronto`; "universidad" o "larga" → `formarme_mas`; si no, `no_se`.
- `preocupacion` → códigos por palabras: "caro", "pagar", "costo" o "pensión" → `costo`; "ciudad" o "mudar" → `ciudad`; "pronto", "tiempo" o "demorar" → `tiempo`; "papá", "mamá", "familia" o "padres" → `familia`; "equivoc" o "elegir mal" → `equivocarme`; "nota" → `notas`.
- Pesos = puntos iniciales (sin dilemas). Responde en S5 con `S6_feedback`.

## 8. API HTTP (`adapters/inbound/http`)

- `esquemas.py` implementa el contrato v0.2 tal cual, con `extra="forbid"` en todo lo que entra.
- Rutas, con tags para `/docs`:

| Ruta | Tag |
|---|---|
| `GET /api/v1/health` | sistema |
| `GET /api/v1/profiles` | demo |
| `POST /api/v1/orientation/turn` | orientación |
| `POST /api/v1/orientation/resume` | orientación |

- `GET /health` responde `{"estado": "ok", "contrato": "0.2", "carreras": 40, "banco": "1.0", "proveedor_ia": "gemini"}`. No revela claves.
- `mapeo.py` convierte el `Perfil` del dominio al `Perfil` del contrato: etiquetas → textos, ambición → texto, preocupaciones → textos unidos por "; ".
- **Errores:** un manejador por tipo con el formato único del contrato. Un error inesperado responde 500 con `{"error": {"codigo": "interno", "mensaje": "Algo falló de nuestro lado. Intenta de nuevo.", "detalle": {}}}`, sin traza ni cuerpo de la solicitud.
- **CORS:** orígenes de `FRONTEND_ORIGIN` (separados por coma); métodos `GET` y `POST`; cabecera `Content-Type`.
- **Límites** (en memoria, ventana deslizante): `LIMITE_TURNOS_POR_MINUTO` por sesión; `LIMITE_SESIONES_NUEVAS_POR_MINUTO` y `LIMITE_RETOMAR_POR_MINUTO` por IP. La IP solo vive en memoria durante la ventana; nunca se registra.
- Cuerpos de más de 16 KB → 413.

## 9. Seguridad y privacidad

- `privacidad.enmascarar` reemplaza antes de la IA:
  - DNI (8 dígitos seguidos) → `[dni]`;
  - celulares (9 dígitos que empiezan con 9, con o sin espacios o guiones) → `[telefono]`;
  - correos → `[correo]`.
- `message` no se guarda en la sesión, ni en eventos, ni en logs.
- Uvicorn corre con `--no-access-log`, porque su log de acceso guarda la IP. Los logs de la app no incluyen cuerpos.
- Secretos solo en `.env` (ignorado por git). `.env.example` sin valores reales.
- El frontend nunca recibe claves. Las variables `VITE_*` son públicas.
- Checklist de la Fase 5: buscar en el código que ningún modelo guardado tenga campos de texto libre.

## 10. Configuración (`.env.example`)

```dotenv
# ---------- Secretos: solo en .env, nunca en el repo ----------
GEMINI_API_KEY=
OPENROUTER_API_KEY=
SUPABASE_SECRET_KEY=

# ---------- Propiedades: valores por defecto seguros ----------
LLM_PROVIDER=reglas                 # reglas | gemini | openrouter
GEMINI_MODEL=                       # modelo flash gratuito vigente; verificar en Google AI Studio
OPENROUTER_MODEL=
IA_TIMEOUT_SEGUNDOS=6
IA_REFORMULAR=true

CATALOG_PATH=data/manantial-carreras.csv
EXTENDED_CATALOG_PATH=data/carreras-ampliadas.csv
PROFILES_PATH=data/manantial-perfiles.csv
BANCO_PATH=data/banco-preguntas.yaml
SINONIMOS_PATH=data/sinonimos-gustos.yaml
RIESGO_PATH=data/riesgo-palabras.yaml
EVENTOS_PATH=var/eventos.jsonl

SESIONES_BACKEND=memoria            # memoria | supabase
SUPABASE_URL=
SESION_TTL_MINUTOS=120
CODIGO_RETORNO_DIAS=7

LIMITE_TURNOS_POR_MINUTO=30
LIMITE_SESIONES_NUEVAS_POR_MINUTO=20
LIMITE_RETOMAR_POR_MINUTO=10

FRONTEND_ORIGIN=http://localhost:5173
```

`config.py` falla al arrancar si `LLM_PROVIDER=gemini` sin `GEMINI_API_KEY` (y lo mismo con OpenRouter y Supabase).

## 11. Ejecución local

`scripts/iniciar-backend.bat` (Windows):
1. Ir a `backend/`.
2. Crear `.venv` si no existe (`py -3.12 -m venv .venv`, o `python -m venv .venv`).
3. Activar el entorno e instalar `requirements.txt`.
4. Copiar `.env.example` a `.env` si no existe.
5. Correr `uvicorn main:app --app-dir src --reload --no-access-log --port 8000`.
6. Mostrar: "API lista en http://localhost:8000/docs".

`iniciar-backend.sh` hace lo mismo en Mac y Linux. `probar-backend.bat` instala `requirements-dev.txt` y corre `pytest -q`.

`scripts/exportar_openapi.py` escribe `docs/openapi.json` sin levantar el servidor. El frontend genera sus tipos con:

```bash
npx openapi-typescript ../docs/openapi.json -o src/shared/api/tipos.ts
```

## 12. Pruebas

Pocas y de flujo, con `LLM_PROVIDER=reglas` (sin red). `conftest.py` crea la app con adaptadores de prueba y un archivo de eventos temporal.

| Archivo | Qué verifica |
|---|---|
| `test_flujos.py` | 1. **P01, camino feliz:** S2 "No conozco bien las carreras" + "No sé si me alcanza el dinero" → ruta información, presupuesto primero (`700_1200`), ambición `trabajar_pronto` → 3 opciones con al menos una técnica; C27 aparece como `publica_o_beca` si sale; completitud 100 tras los dilemas.<br>2. **P10, exploración:** salta S1 y elige "No sé qué me gusta" → ruta exploración, `S3_dia_ideal` primero, gusto parte en 1 punto → 3 opciones.<br>3. **P09, presupuesto bajo:** "No sé si me alcanza el dinero" → `S3_presupuesto` primero; `hasta_700` → ninguna opción `sin_ruta_publica`.<br>4. **Conflicto familiar:** "Mi familia quiere otra cosa" → `R_presion` ("Tenso") → ruta conflicto; el estudiante elige el gusto y la familia, la viabilidad → `family_comparison_note` nombra la diferencia y hay 3 opciones.<br>5. **Código de retorno:** modo familia diferida → al cerrar S7 llega `codigo_retorno`; `POST /resume` lo retoma en los dilemas de familia y termina con la nota comparativa. |
| `test_rubrica_perfiles.py` | Los 10 perfiles por `current_profile`: ≥ 3 opciones; P09 sin `sin_ruta_publica`; P04 y P07 con aviso de sede; todas con `origen_dato` y porqué. Es la rúbrica pública de `logica-orientacion.md` §9 |
| `test_contrato.py` | `/openapi.json` tiene las 4 rutas; respuesta a una pregunta vieja → 409; campo desconocido (`dni`) → 422; código inexistente → 422; `questioning` siempre trae pregunta; cada JSON de `docs/ejemplos/` valida contra `TurnoRespuesta` o el error correspondiente |

**Ejemplos compartidos con el frontend (`docs/ejemplos/`, Fase 3).** Respuestas completas generadas por el backend real con datos del catálogo y del banco, una por caso: `turno-pregunta.json` (S2), `turno-recomendaciones.json` (S5: `ready`, 3 carreras y `S6_feedback`), `turno-aviso-riesgo.json` (`aviso` y `R_continuar`), `turno-codigo-retorno.json`, `turno-familia.json` (`family_comparison_note`), `turno-cierre.json` (S8, `pregunta: null`) y `error-409.json`. El frontend los usa como fixtures; si el contrato cambia, la prueba falla y se regeneran.
| `test_reglas.py` | Pocas y por tabla: estado económico (incluido C30 con P = 800 → privada alcanzable); pesos (0,4/0,3/0,3 y 0,6/0,2/0,2); capacidad sin notas = 0,5; `enmascarar` con DNI, celular y correo |
| `test_riesgo.py` | Un `message` con riesgo explícito → `aviso` con las 2 líneas y `R_continuar`; "Seguir" vuelve a la pregunta pausada; el texto no aparece ni en la sesión ni en `eventos.jsonl` |

## 13. Fases de implementación

| Fase | Entrega | Listo cuando |
|---|---|---|
| **F0 Andamiaje** | `requirements*.txt`, `pytest.ini`, `config.py`, `main.py` con `/health`, scripts `.bat` y `.sh`, `var/` y `.venv/` en `.gitignore` | `iniciar-backend.bat` abre `/docs` y `pytest` corre una prueba de humo |
| **F1 Dominio y datos** | `catalogo_csv`, `catalogo`, `economia`, `capacidad`, `gustos` (+ `sinonimos-gustos.yaml`), `viabilidad`, `pesos`, `motor`, `explicaciones` | `test_reglas.py` pasa y el motor devuelve ≥ 3 opciones para P01–P10 |
| **F2 Banco y flujo** | `banco_yaml` con validación, `flujo`, `retroalimentacion`, `familia`, `codigos` | Un recorrido por código llega a S8 en cada una de las 5 rutas |
| **F3 API y sesiones** | `esquemas`, `rutas`, `mapeo`, `errores`, `limites`, `sesiones_memoria`, `eventos_jsonl`, `servicio_orientacion`, perfiles de demo, CORS; `exportar_openapi.py` (adelantado para el frontend) y `docs/ejemplos/` (§12) | `test_contrato.py`, `test_flujos.py` y `test_rubrica_perfiles.py` pasan; `docs/openapi.json` y los ejemplos están publicados |
| **F4 IA, privacidad y riesgo** | `privacidad`, `riesgo` (+ `riesgo-palabras.yaml`), `ia_reglas`, `ia_gemini`, `ia_openrouter`, reformulación con guardas | `test_riesgo.py` pasa; con clave de Gemini, un turno real funciona; sin red, el turno sigue |
| **F5 Entrega** | `backend/README.md` actualizado, `.env.example` completo, revisión Zero-PII, prueba con el frontend real | Los 5 flujos y la demo P01–P10 funcionan de punta a punta con el frontend |
| **F6 Opcional** | `sesiones_supabase` con el SQL de §6.7; script de reporte agregado (solo celdas con ≥ 5 sesiones) | El código de retorno sobrevive a un reinicio |

Un commit por fase, con mensaje en español, con la identidad de git de quien trabaja y **sin** líneas `Co-Authored-By` (ver `CLAUDE.md`).

## 14. Fuera de alcance v1 (etapa 2)

- Pesos dinámicos durante la conversación (`logica-orientacion.md` §12).
- Árbol de preguntas aprendido del registro anónimo.
- ETL con MCP de ingresos y demanda (ADR 0004): es un trabajo aparte; el motor no muestra ingresos hasta que exista el CSV aprobado.
- Voz, LangGraph, panel de métricas y Supabase obligatorio.

## 15. Preguntas abiertas para el equipo

- **Frontend:** ¿qué datos mandan o necesitan las pantallas de juegos, FODA y becas? ¿Confirman el tipo `swipe`? De becas no tenemos datos en el catálogo.
- **Línea 113:** confirmar la ruta exacta de marcado antes de la demo.
- **Enlaces oficiales** de Mi Carrera y SOVIO para el cierre (los muestra el frontend).
- **Modelo de Gemini:** el nombre del modelo gratuito vigente para `GEMINI_MODEL`.
- **Demo:** ¿backend local con el `.bat` o desplegado en algún servicio gratuito?
- **Riesgo:** quién revisa la lista de palabras de §4.5.
