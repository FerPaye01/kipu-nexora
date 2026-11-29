# Lógica de orientación · diseño v0.1

> **Estado:** borrador para validar con el equipo. Lo marcado **(por confirmar)** son propuestas, no decisiones.
> **Alcance:** backend (flujo, reglas y datos). La interfaz la definen Johan y Jhosselyn.

## 1. Alcance y principios
- Somos **recomendadores**: no terapeutas, ni pediatras, ni coaches de vida.
- **Orienta, nunca decide.** Siempre al menos **3 opciones comparables**, con el porqué.
- **Cero alucinaciones:** costos, requisitos y duración salen del catálogo, nunca del modelo de IA.
- **Privacidad (Zero-PII):** sesiones anónimas, sin datos reales de menores.
- **Costo cero** y **español claro**, sin jerga técnica ni de comandos: botones, tarjetas y respuestas rápidas.
- Los casos de riesgo (violencia, crisis) **se derivan**, no se tratan.

## 2. Antecedentes (qué ya existe en Perú y la región)
| Sistema | Qué ofrece | Nota |
|---|---|---|
| **Mi Carrera (MTPE / SOVIO)** | 4 módulos: carreras, universidades e institutos, financiamiento y becas, apoyo vocacional; test; sueldos reales de Planilla Electrónica; **asistente virtual con IA (MiCa)** | Cifras de uso y de "claridad vocacional" son del propio ministerio, no una evaluación independiente |
| **Ponte en Carrera (Minedu, MTPE, IPAE)** | Oferta educativa, demanda laboral, test vocacional, financiamiento | Existe desde 2015 |
| **INACAP (Chile)** | Chat de orientación con IA desde los 13 años | Reporta 72 mil usuarios y 470 mil conversaciones en su primer año (dato de prensa) |
| **Chatbot en Ecuador** | Estudio cuasi-experimental con 351 estudiantes, contrastado con el test de SENESCYT | Modelo de cómo evaluar un chatbot contra un test establecido |

**Consecuencia:** tener un LLM **no** nos diferencia. Nuestro diferencial defendible es el **diseño del flujo**:
1. Explica el porqué de cada recomendación y marca lo no verificado.
2. Flujo adaptativo según el tipo de indecisión, no el mismo cuestionario para todos.
3. Lo económico como **tres estados** (privada alcanzable / pública o beca / sin ruta pública), no un filtro sí/no.
4. **Mediación familiar:** dos juegos de pesos (estudiante y familia) y una zona de acuerdo.
5. Retroalimentación que reordena y **explica el cambio**.

No afirmamos que nadie más haga mediación familiar: no la encontramos en la revisión.

## 3. Modelo de decisión
### 3.1 Cuatro vectores (a partir de los CSV)
| Vector | Fuente | Cómo se usa |
|---|---|---|
| **Gustos** | `intereses`, `intereses_afines` | Vocabulario controlado (etiquetas del catálogo) |
| **Capacidad** | 7 notas MINEDU (`AD > A > B > C`) + autoeficacia | Promedio en `cursos_relacionados` + pregunta de 5 opciones |
| **Dinero** | `presupuesto_mensual_soles`, `pension_min/max` | Tres estados económicos (3.3) |
| **Contexto** | `preferencia`, `preocupacion` | Clasificador de restricciones (3.5) |

Tres ejes conceptuales: **campo** (gusto), **nivel** (ambición) y **capacidad**. La ambición es **una sola pregunta**: ¿empezar a trabajar pronto o formarte más tiempo? Se conecta con `duracion_anios`.

### 3.2 Gustos: vocabulario controlado
El emparejamiento literal es pobre (P10: 0 coincidencias; P04 y P08: 2). La IA **solo traduce** lo que dice el estudiante a las etiquetas de `intereses_afines`; el emparejamiento posterior es **determinista**. El swipe y los juegos producen esas etiquetas directamente.

### 3.3 Dinero: tres estados
Con `pension_min <= presupuesto`, 33 de 40 carreras pasan siempre, así que no sirve como único filtro.
1. **Privada alcanzable:** `pension_max <= presupuesto`.
2. **Pública o beca:** `pension_min == 0` y `pension_max > presupuesto`. Cuesta 0, pero depende del examen de admisión, que el catálogo no cuantifica.
3. **Sin ruta pública:** `pension_min > presupuesto` (7 carreras).

Las privadas más baratas cuestan S/ 700: por debajo de eso la ruta privada está cerrada.

**Cómo preguntar el presupuesto (por confirmar):** no una cifra exacta, sino rangos en palabras del estudiante, marcados como *estimado por el estudiante* y confirmables por la familia:
- "Creo que solo podríamos pagar pública o con beca" (< S/ 700)
- "Algo hasta unos S/ 1,200 al mes" (14 carreras cubiertas)
- "Más de S/ 1,800" (18 de 40)
- "No sé" → se muestra primero pública o beca y se pide confirmar en familia.

### 3.4 Capacidad
- Puntaje por carrera = promedio de las notas en sus `cursos_relacionados` (AD=4, A=3, B=2, C=1).
- Autoeficacia: *"¿te ves capaz de…?"* con **5 opciones con etiquetas en palabras** (nada / poco / algo / bastante / muy capaz). No es análisis de sentimientos: es pregunta cerrada.

### 3.5 Contexto: tipos de preocupación
Las 10 preocupaciones de los perfiles caen en pocos tipos: **tiempo** (P01), **costo** (P04, P09), **duración y aguante** (P02), **presión o conflicto familiar** (P03, P08), **miedo a elegir mal** (P05), **notas bajas en letras** (P06), **ciudad** (P07), **indecisión** (P10).

### 3.6 Pesos
- No hay pesos universales: se obtienen **de cada persona** con 3 dilemas en lenguaje cotidiano (comparación por pares, al estilo AHP, sin la escala 1–9).
- Los pesos se convierten por normalización de sumas y se afinan durante la sesión.
- Ejemplo de dilema: *"¿qué prefieres: algo que te encanta pero es difícil, o algo que te gusta bastante y es más seguro?"*

### 3.7 Reglas de salida
- Siempre ≥3 opciones; mezclar técnica (3 años) y universitaria (5+) cuando haya restricción de tiempo o dinero.
- Cada opción: porqué para el estudiante, estado económico, requisitos, duración, salidas laborales, `origen_dato`.
- Si la confianza es baja, se dice y se marca como **"primer paso"**.

## 4. Flujo (árbol de estados)
```
S0 Entrada ─ modo: solo | familia en vivo | familia diferida (sesión anónima)
S1 Descripción breve (opcional; si la omite → exploración)
S2 Clasificación de indecisión (3–4 preguntas)
     ├─ "No sé qué me gusta"        → Ruta EXPLORACIÓN (swipe, "días en la vida")
     ├─ "No conozco las carreras"   → Ruta INFORMACIÓN (fichas cortas por área)
     ├─ "Mis papás quieren otra cosa" → Ruta CONFLICTO (activa modo familia)
     └─ Perfil claro                → Ruta DIRECTA
S3 Captura adaptativa (la 1.ª carrera mencionada es una hipótesis, no una conclusión)
S4 Dilemas de pesos (3)
S5 Recomendación (≥3, con porqué y estado económico)
S6 Retroalimentación (¿cuál te llamó más/menos y por qué?) → reordena y explica el cambio
S7 Resumen para la familia / respuesta diferida del padre (código de retorno)
S8 Cierre: próximos pasos y derivación (Mi Carrera, SOVIO)
Transversal: protocolo de riesgo (sección 7)
```
Base conceptual: la taxonomía de Gati agrupa las dificultades en **falta de preparación, falta de información e información inconsistente**. Se usa como **guía conceptual** para decidir la ruta, **no como test validado ni diagnóstico**.

**Qué respalda la evidencia y qué no** (Rossier et al., 2022, validación de la versión francesa del CDDQ, leída completa):
- Muestra: 1.748 participantes de **Suiza (813) y Francia (935)**, de 13 a 29 años (media 18,05). La submuestra de estudiantes suizos tiene media de 15,8 años. Son **solo dos países europeos francófonos**.
- El cuestionario tiene **34 ítems en escala de 9 puntos** y se aplicó a adolescentes desde los 13 años.
- Por edad se compararon **adolescentes de 13 a 18 (n = 909) y adultos de 19 a 29**: la medición fue equivalente, con la excepción de un ítem. **No se analizó 16–17 por separado.**
- La estructura de tres bloques no encajó bien al inicio (CFI 0,858). Llegó a 0,916 cuando los autores permitieron 12 covarianzas entre errores de ítems muy parecidos y conectaron un ítem al puntaje total; no cambiaron preguntas, ajustaron el modelo. La fiabilidad del puntaje total fue alta (0,93), pero la de las subescalas fue menor (0,58 a 0,87).
- Autoeficacia y autoestima predijeron las dificultades (explicaron 38 % de la varianza del puntaje total), lo que apoya incluir una pregunta de autoeficacia.
- El artículo dice que el cuestionario se ha adaptado en más de 60 países, citando a otros. Levin et al. (2020) hablan de **más de 50 países en uso**; la validación de la estructura se hizo en 7 países (Levin et al., 2020), 13 y 16 países (otros estudios del mismo grupo). No verificamos si Perú está entre ellos.

**Límites para nuestro caso:** no hay validación en Perú, ni para 16–17 por separado, y **no usaremos el cuestionario validado**: nuestras 3 o 4 preguntas de ruta son propias y **no validadas**. Por eso el flujo se describe como *inspirado en* esa taxonomía, y no afirmamos que midamos esas dificultades. El mapa de las 10 dificultades a nuestras rutas y el resto de la evidencia están en [`cruce-evidencia-diseno.md`](cruce-evidencia-diseno.md).

### 4.1 Hipótesis inicial y "días en la vida"
La primera respuesta ("ingeniería civil") se guarda como **hipótesis**. Se contrasta con dos escenas concretas que requieren la misma habilidad (p. ej. matemática) pero tareas distintas, y el estudiante elige cuál le atrae. Es propuesta de diseño; la evidencia respalda que las aspiraciones se ven influidas por la exposición (medios) y que conviene combinar métodos narrativos con inventarios.

### 4.2 Retroalimentación
Tras la recomendación se pide la opción que más y la que menos gustó, con motivo en botones: *me gusta el área / muy larga / muy cara / mis papás no aceptarían / no me veo capaz*. Cada motivo ajusta un peso o restricción concreta. Se **explica el cambio** ("subí esta opción porque dijiste que prefieres algo más corto"). Si lo declarado y lo revelado discrepan, se pregunta con tacto. Una contradicción es información, no un error.

## 5. Preguntas cortas y adaptativas
Dos capas separadas:
1. **Qué preguntar (determinista):** una política sobre los campos del perfil decide la siguiente pregunta según lo que falta, las incertidumbres y las contradicciones. Es testeable.
2. **Cómo decirlo (LLM):** reformula la pregunta en lenguaje claro según cómo escribe el estudiante, con restricciones (frases cortas, sin jerga, explica términos como *exonerar* o *pensión* la primera vez). Si el modelo falla, se usa el texto base.

No se necesita un corpus de jerga peruana: un **glosario mínimo** (~30 términos de admisión y costos) y una instrucción de registro. La escala de respuesta cerrada es de **5 opciones con etiquetas**. Es una decisión de interfaz: el propio CDDQ usa 9 puntos con adolescentes desde los 13 años, así que 9 puntos no son imposibles a los 16–17.

Cuestionarios largos degradan la calidad de las respuestas (fatiga, respuestas al azar); por eso se prefieren preguntas cortas y adaptativas. La coherencia se exige **preguntando**, no penalizando.

### 5.1 Banco de preguntas curado
La IA **no inventa las preguntas de fondo**: una pregunta floja o sosa arruina el flujo. Existe un **banco curado** de preguntas, alimentado con estudios de psicología vocacional, y el LLM solo las reformula (capa 2). Cada pregunta tiene un identificador, el campo del perfil que alimenta y su tipo.

Clasificación simple (v1; se refina en la etapa 2):
| Tipo | Para qué sirve |
|---|---|
| **Notas y capacidad** | Contrastar lo declarado con las notas y la autoeficacia |
| **Aspiraciones** | Conocer qué quiere y por qué (incluye la hipótesis inicial) |
| **Aspiración bajo dificultad** | ¿Mantiene esa aspiración si hay riesgo, esfuerzo o costo? |
| **Contraparte de la opción** | Mostrar lo que exige cada carrera, no solo lo que gusta |
| **Contexto y preocupación** | Tiempo, costo, familia, lugar |
| **Coherencia** | Repetir una idea parafraseada para detectar contradicciones |

**Preguntas de contraparte:** poner a prueba la aspiración mostrando las exigencias reales de la opción. Con los datos que **ya tenemos** se pueden derivar: **duración** (`duracion_anios`), **costo** (`pension_*`), **competitividad y requisitos** (`requisitos`: examen muy competitivo, costo de instrumental, examen médico, prueba de aptitud) y **carga académica** (`cursos_relacionados`, p. ej. Matemática + Ciencia). Exigencia mental o física no está en el catálogo: queda como mejora futura (sección 12). Ejemplo: *"Esta carrera dura 7 años y su examen de ingreso es muy competitivo. ¿Sigue siendo tu favorita?"*

## 6. Mediación familiar
- **Tres modos:** *solo*, *familia en vivo* (mismo dispositivo y momento) y *familia diferida* (el padre responde después, por separado, con el `codigo_retorno`).
- El padre responde **los mismos dilemas**; el sistema muestra dónde coinciden y dónde chocan, y propone opciones en la **zona de acuerdo**.
- El apoyo parental puede ser ayuda u obstáculo según la conducta (apoyo, interferencia, falta de implicación). El modo familia convierte la presión en **información compartida**, no en bando.
- **Sesgos frecuentes** ("el arte no da trabajo"): se contrastan con datos de demanda laboral e ingresos **cuando existan fuentes citables** (ver sección 8).
- Mostrar el "lado cool" de las carreras no debe empujar a ninguna: las fichas de "día en la vida" existen para todas por igual.

## 7. Protocolo de riesgo
Respuesta **graduada**, sin alarmar:
1. **Presión ambigua** ("me dicen que debo elegir"): una pregunta suave con botones (*tranquilo / tenso / me gritan o me castigan / prefiero no decir*).
2. **Violencia o crisis explícita:** se **pausa la orientación**, se valida y se muestran la **Línea 113 opción 5** (salud mental, 24 h, gratuita) y la **Línea 100** (violencia familiar). Confirmar la ruta exacta de marcado antes de publicar.
3. Siempre existe la salida *"no quiero hablar de esto"*. No se guarda nada con identificadores.
4. El clasificador se equivocará en ambos sentidos: por eso responde con una **pregunta**, no una conclusión. El silencio no se interpreta como señal clínica.

## 8. Datos pendientes y límites conocidos
- **Ubicación y sedes:** el catálogo no las tiene (afecta a P04 y P07). **Decidido:** límite conocido, con aviso "verifica la sede".
- **Demanda laboral e ingresos:** el catálogo tampoco los tiene. **Decidido:** sin carga manual; queda como integración futura (sección 12). No se inventan cifras.
- **Presupuesto:** rangos propuestos en 3.3 **(por confirmar)**.
- **Probabilidad de ingreso a pública:** el catálogo no la cuantifica.
- **Taxonomía de Gati:** guía conceptual. Validada en Suiza y Francia (13 a 29 años), no en Perú ni para 16–17 por separado; nuestras preguntas de ruta no están validadas (ver sección 4).
- **Datos oficiales:** los CSV están en `backend/data/` (ver su README).

## 9. Evaluación (honesta)
No podemos hacer una evaluación independiente de eficacia en este plazo ni con menores. Sí:
1. **Conjunto de prueba reproducible:** los 10 perfiles con una **rúbrica pública** de comportamientos esperados (≥3 opciones, estado económico correcto, ruta correcta para P10, aviso de límite para P04/P07). Cualquier jurado puede correrla.
2. **Métricas anónimas de calidad de captura:** % de perfil completo, contradicciones resueltas, acuerdo familiar alcanzado, "¿te sientes más seguro?".
3. **No afirmamos eficacia** sobre decisiones de vida. Un seguimiento a una semana con el código de retorno queda como mejora.

## 10. Pruebas
Pocas y **de flujo** (de punta a punta por la API, con un adaptador de IA falso gracias al puerto hexagonal):
1. Camino feliz: `P01` llega a 3 recomendaciones.
2. Indeciso: `P10` entra en exploración y termina con 3 opciones.
3. Presupuesto bajo: `P09` recibe ruta pública o beca.
4. Conflicto familiar: pesos distintos de estudiante y padre.
5. Retorno con `codigo_retorno`: la sesión continúa.

## 11. Decisiones
**Tomadas (2026-11-29):**
- [x] Ubicación: **límite conocido** en producto. No se amplía el catálogo por ahora.
- [x] Sin carga manual de datos de ingresos o demanda: queda como **integración futura** (sección 12).
- [x] Voz: **mejora futura** (sección 12).
- [x] CSV oficiales publicados en `backend/data/`.

**Abiertas:**
- [ ] Rangos de presupuesto (3.3)

## 12. Mejoras futuras (fuera del MVP)
- **Ingresos y demanda laboral por integración**, no por carga manual: conectar una fuente abierta del MTPE (por ejemplo a través de un servidor MCP o un conector propio) y cruzarla con las carreras del catálogo. Hay que verificar licencia, formato y vigencia de los datos antes de integrarlos.
- **Catálogo ampliable de forma dinámica**, con `origen_dato` para conservar la auditabilidad.
- **Exigencias mentales y físicas por carrera** como capa editorial adicional, solo si hay fuente.
- **Modo voz**: transcripción en el navegador y envío solo de texto (el audio es dato personal).
- **Clasificación más fina** del banco de preguntas (etapa 2).
- **Seguimiento a una semana** con el código de retorno.

## 13. Referencias
Revisadas **solo en resumen o extracto**: verificar antes de citar en el pitch.
- Gottfredson, L. *Circumscription and compromise*: https://www1.udel.edu/educ/gottfredson/reprints/2004CCCentry.htm
- Rossier, J., Rochat, S., Sovet, L. & Bernaud, J.-L. (2022). *Validation of a French Version of the CDDQ*, Journal of Career Development 49(4), 906–921. DOI: 10.1177/08948453211009975 (leído completo).
- Gati, I., Krausz, M. & Osipow, S. (1996). *A taxonomy of difficulties in career decision making*: https://cris.huji.ac.il/en/publications/a-taxonomy-of-difficulties-in-career-decision-making-2/
- Villalobos & Hernández (2025). Instrumento diagnóstico, Chiclayo: https://saber.ucv.ve/ojs/index.php/rev_arete/article/view/32649/144814497572
- Lent, Brown & Hackett (2000). *Contextual supports and barriers to career choice*, J. Counseling Psychology 47(1), 36–49.
- Apoyo, interferencia y falta de implicación parental: https://pmc.ncbi.nlm.nih.gov/articles/PMC6393363
- Escalas de respuesta en niños y adolescentes: https://pmc.ncbi.nlm.nih.gov/articles/PMC6127069 · https://link.springer.com/content/pdf/10.1023/B:QUQU.0000013236.29205.a6.pdf
- AHP (comparaciones por pares): https://arxiv.org/pdf/2509.06388
- Entrevista de construcción de carrera vs inventario de intereses: https://core.ac.uk/works/97095209
- Medios y aspiraciones (Gehrau et al., 2016): https://doi.org/10.1080/08838151.2016.1203319
- Aspiraciones de adolescentes (OCDE): https://www.edweek.org/ew/articles/2020/01/22/students-dream-jobs-out-of-sync-with.html
- Longitud del cuestionario y calidad de datos: https://www.iser.essex.ac.uk/wp-content/uploads/files/working-papers/iser/2010-36.pdf
- Mi Carrera (prensa oficial): https://www.elperuano.pe/noticia/299958-que-estudiar-el-mtpe-ofrece-orientacion-vocacional-gratuita-para-decidir-con-informacion
- INACAP (prensa): https://www.elmostrador.cl/agenda-pais/agenda-digital/2026/05/22/la-ia-gana-espacio-en-la-orientacion-vocacional-y-ya-suma-mas-de-470-mil-conversaciones/
- Chatbot Ecuador (351 estudiantes): https://doaj.org/article/a5ea5044ec3f46ebbc0e7c5aa8973197
- Línea 113 (MINSA): https://www.gob.pe/institucion/minsa/noticias/1445771-minsa-ofrece-atencion-gratuita-en-salud-mental-ante-casos-de-violencia-y-acoso-escolar
