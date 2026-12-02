# Lógica de orientación · diseño v0.2

> **Estado:** v0.2 (29-11-2026). Fórmula, dilemas, regla del dinero y rangos de presupuesto aceptados para v1; se revisarán a detalle después. Lo marcado **(por confirmar)** sigue siendo propuesta. Cómo se construye: [`plan-backend.md`](plan-backend.md).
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
El emparejamiento literal es pobre (P10: 0 coincidencias; P04 y P08: 2). La IA **solo traduce** lo que dice el estudiante a las 49 etiquetas de `intereses_afines`; el emparejamiento posterior es **determinista**. El swipe (19 tarjetas que cubren las 40 carreras) y la pregunta de "día ideal" producen esas etiquetas directamente. Si la IA falla, una lista de sinónimos (`backend/data/sinonimos-gustos.yaml`) hace la traducción básica.

**Afinidad de gustos (G, de 0 a 1):**
- G = etiquetas del estudiante que coinciden con las de la carrera ÷ etiquetas de la carrera.
- Si el estudiante eligió áreas (ruta información) y la carrera es de una de ellas: +0,25, con tope 1.
- Sin ninguna señal de gustos, G = 0 para todas y la recomendación se presenta como **primer paso** (3.7).

### 3.3 Dinero: tres estados
Con `pension_min <= presupuesto`, 33 de 40 carreras pasan siempre, así que no sirve como único filtro. Del catálogo solo sabemos la pensión mínima y la máxima de cada carrera: si el mínimo es 0, hay opción pública o con beca; si es mayor que 0, ese mínimo es la opción privada más barata.

Regla (decidida el 29-11), con P = presupuesto mensual:
1. **Privada alcanzable:** se sabe que al menos una opción privada entra en P:
   - mínimo = 0 y máximo ≤ P;
   - o mínimo > 0 y mínimo ≤ P. Se muestra "desde S/ mínimo". Ejemplo: C30 cuesta de S/ 350 a 900 y P = 800.
2. **Pública o beca:** mínimo = 0 y máximo > P. Cuesta 0, pero depende del examen de admisión, que el catálogo no cuantifica.
3. **Sin ruta pública:** mínimo > P. No hay opción gratuita y la privada más barata no entra.

**Presupuesto (decidido):** se pregunta por rangos, como *estimado del estudiante* que la familia puede confirmar. Para no prometer de más, se usa el **límite bajo** de cada rango:

| Respuesta | P usado |
|---|---|
| Menos de S/ 700, o solo pública o con beca | 0 |
| Entre S/ 700 y S/ 1,200 | 700 |
| Entre S/ 1,200 y S/ 1,800 | 1,200 |
| Más de S/ 1,800 | 1,800 |
| No sé | 0 (se muestra primero lo público o con beca y se pide confirmar en familia) |

En la demo con los perfiles `P01`–`P10` se usa el presupuesto exacto del perfil.

**Valor económico para el puntaje (E):** privada alcanzable 1,0 · pública o beca 0,6 · sin ruta pública 0.

### 3.4 Capacidad
- Notas: AD = 4, A = 3, B = 2, C = 1. "No sé" no cuenta.
- Capacidad por carrera (C, de 0 a 1) = (promedio de las notas conocidas en sus `cursos_relacionados` − 1) ÷ 3. Sin ninguna nota conocida, C = 0,5 (neutral).
- Autoeficacia: *"¿te ves capaz de…?"* con **5 opciones con etiquetas en palabras** (nada / poco / algo / bastante / muy capaz). No cambia el puntaje de las carreras: ajusta el tono y cuánta información se muestra por turno. No es análisis de sentimientos: es pregunta cerrada.

### 3.5 Contexto: tipos de preocupación
Las 10 preocupaciones de los perfiles caen en pocos tipos: **tiempo** (P01), **costo** (P04, P09), **duración y aguante** (P02), **presión o conflicto familiar** (P03, P08), **miedo a elegir mal** (P05), **notas bajas en letras** (P06), **ciudad** (P07), **indecisión** (P10).

### 3.6 Pesos
Tres criterios: **gusto** (G), **capacidad** (C) y **viabilidad** (V: dinero y tiempo).

- No hay pesos universales: se obtienen **de cada persona** con 3 dilemas en lenguaje cotidiano (comparación por pares al estilo AHP, sin la escala 1–9): gusto contra facilidad, gusto contra viabilidad y facilidad contra viabilidad.
- **Puntos de partida:** gusto 2, capacidad 1, viabilidad 1. Si el estudiante marcó "No sé qué me gusta", el gusto empieza en 1.
- **Cada dilema:** la opción elegida suma 2 puntos a su criterio; "Me da igual" suma 1 a cada uno.
- **Peso** = puntos del criterio ÷ suma de puntos. Sin preferencias claras quedan 0,4 / 0,3 / 0,3; si elige el gusto en sus dos dilemas, 0,6 / 0,2 / 0,2.
- Ejemplo de dilema: *"¿Algo que me encanta, aunque me cueste, o algo que me gusta y se me da fácil?"*
- **Por qué el gusto parte con ventaja, pero no fija:** la evidencia revisada respalda que el ajuste interés–carrera se relaciona con rendimiento y permanencia (Nye et al., 2012) y que los alumnos valoran mucho lo que no es dinero (Hastings et al., 2015). No dice que el gusto pese siempre más. Además, a los 15–17 años los gustos todavía se están formando, la tele e internet los influyen mucho, y varios los descubren recién estudiando la carrera (experiencia del equipo). Por eso el gusto es el punto de partida, los dilemas lo pueden cambiar y, sin señales de gusto, la recomendación se presenta como primer paso.
- **v1: pesos fijos después de los dilemas.** La retroalimentación cambia restricciones, no pesos (4.2). Que los pesos se ajusten solos durante la conversación queda para la **etapa 2** (sección 12).

### 3.7 Puntaje y reglas de salida
**Viabilidad (V, de 0 a 1)** = 0,7 × E + 0,3 × T, donde E es el valor económico (3.3) y T el ajuste de duración según la ambición:

| Ambición | 3 años | 5 años | 6–7 años |
|---|---|---|---|
| Trabajar pronto | 1,0 | 0,3 | 0,1 |
| Formarme más | 0,5 | 1,0 | 1,0 |
| No sé o sin dato | 1,0 | 1,0 | 1,0 |

El catálogo solo tiene carreras de 3, 5, 6 y 7 años.

**Puntaje** = peso_gusto × G + peso_capacidad × C + peso_viabilidad × V (de 0 a 1).

**Selección:**
1. Se quitan las carreras excluidas por la retroalimentación y las **sin ruta pública**, salvo la carrera hipótesis si el estudiante la confirmó; esa entra con su aviso de costo.
2. Se ordena por puntaje. Empates: mayor V, luego menor duración, luego `id`.
3. Las carreras fijadas con "Me interesa" entran primero. Se toman 3.
4. Si hay restricción de tiempo o dinero (P = 0, ambición "trabajar pronto" o preocupación por tiempo o costo) y las 3 son del mismo tipo, la tercera se cambia por la mejor del otro tipo (técnica o universitaria).
5. Cada opción lleva: porqué para el estudiante, estado económico, requisitos, duración, salidas laborales y `origen_dato`.
6. **Primer paso:** si la mejor opción tiene G = 0, si la ruta es corta o si el perfil está completo en menos de 60 %, se dice que son un primer paso para explorar.
7. **Aviso de sede:** si preocupa la ciudad (o el perfil de demo menciona mudarse o su ciudad), se avisa que el catálogo no tiene sedes.

**Completitud del perfil:** 6 datos (gustos, notas, presupuesto, ambición, preocupación y dilemas). Porcentaje = datos conocidos ÷ 6. Gustos cuenta si hay al menos 2 etiquetas o 1 área; notas, si hay al menos 4 cursos con nota.

## 4. Flujo (árbol de estados)
```
S0 Entrada ─ modo: solo | familia en vivo | familia diferida (sesión anónima)
S1 Descripción breve (opcional; si la omite → exploración)
S2 Clasificación de la dificultad (1 pregunta de opción múltiple; si hay conflicto familiar, una pregunta suave más)
     ├─ "No sé qué me gusta"              → Ruta EXPLORACIÓN ("día ideal", swipe)
     ├─ "No conozco las carreras"         → Ruta INFORMACIÓN (áreas, swipe)
     ├─ "Mi familia quiere otra cosa"     → Ruta CONFLICTO (propone modo familia)
     ├─ "Ahora no quiero pensar en esto"  → Ruta CORTA (pocas preguntas y código para volver)
     └─ Perfil claro / "Ya tengo una idea" → Ruta DIRECTA
S3 Captura adaptativa (la 1.ª carrera mencionada es una hipótesis, no una conclusión; plan por ruta en backend/data/banco-preguntas.yaml)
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

### 4.2 Retroalimentación (v1)
Tras la recomendación, el estudiante toca una tarjeta y elige un motivo. En v1 cada motivo cambia una **restricción**, no un peso, y se **explica el cambio** ("quité las de 5 años o más porque dijiste que es muy larga; entra X, que dura 3 años"):

| Motivo | Qué hace |
|---|---|
| Me interesa | La fija entre las 3 |
| Muy cara | La quita, junto con las que no tienen opción pública |
| Muy larga | Quita esa y las de igual o mayor duración |
| Se ve muy difícil / No me veo ahí | La quita |
| Mi familia no la aceptaría | No la quita: marca conflicto familiar y propone el modo familia al cerrar |
| Quiero saber más | Muestra requisitos, duración y salidas laborales; no cambia el orden |
| Listo, sigamos | Pasa al cierre |

Si una restricción deja menos de 3 opciones, se deshace y se explica por qué. Si lo declarado y lo revelado discrepan, se pregunta con tacto (`S3_coherencia_notas`). Una contradicción es información, no un error.

## 5. Preguntas cortas y adaptativas
Dos capas separadas:
1. **Qué preguntar (determinista):** una política sobre los campos del perfil decide la siguiente pregunta según lo que falta, las incertidumbres y las contradicciones. Es testeable.
2. **Cómo decirlo (LLM):** reformula la pregunta en lenguaje claro según cómo escribe el estudiante, con restricciones (frases cortas, sin jerga, explica términos como *exonerar* o *pensión* la primera vez). Si el modelo falla, se usa el texto base.

No se necesita un corpus de jerga peruana: un **glosario mínimo** (~30 términos de admisión y costos) y una instrucción de registro. La escala de respuesta cerrada es de **5 opciones con etiquetas**. Es una decisión de interfaz: el propio CDDQ usa 9 puntos con adolescentes desde los 13 años, así que 9 puntos no son imposibles a los 16–17.

Cuestionarios largos degradan la calidad de las respuestas (fatiga, respuestas al azar); por eso se prefieren preguntas cortas y adaptativas. La coherencia se exige **preguntando**, no penalizando.

### 5.1 Banco de preguntas curado
La IA **no inventa las preguntas de fondo**: una pregunta floja o sosa arruina el flujo. Existe un **banco curado** de preguntas, alimentado con estudios de psicología vocacional, y el LLM solo las reformula (capa 2). Cada pregunta tiene un identificador, el campo del perfil que alimenta y su tipo.

El banco v1 está en [`backend/data/banco-preguntas.yaml`](../backend/data/banco-preguntas.yaml): 31 preguntas con códigos, efectos y planes de ruta (incluida `S3_reto`, de los NEXI Challenges). El backend lo valida contra el catálogo al arrancar.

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
- **Demanda laboral e ingresos:** el catálogo tampoco los tiene. **Decidido:** etapa 1 con un CSV cargado a mano y revisado por el curador ([ADR 0004](adr/0004-etl-datos-laborales-mcp.md)); integración automática en la etapa 2. Mientras no exista el CSV aprobado, las recomendaciones no muestran ingresos. No se inventan cifras.
- **Presupuesto:** rangos decididos en 3.3 (límite bajo de cada rango).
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
- [x] Ingresos y demanda: CSV manual revisado en la etapa 1 (ADR 0004); integración automática en la etapa 2.
- [x] Voz: **mejora futura** (sección 12).
- [x] CSV oficiales publicados en `backend/data/`.
- [x] Rangos de presupuesto: límite bajo de cada rango; "No sé" cuenta como 0 (3.3).
- [x] Caso intermedio del dinero: privada alcanzable "desde S/ mínimo" (3.3).
- [x] Fórmula del puntaje, dilemas y pesos (3.6 y 3.7).
- [x] Pesos fijos en v1; pesos dinámicos en la etapa 2 (sección 12).
- [x] Sin LangGraph en v1 (ADR 0005) y formularios definidos por el backend (contrato v0.2).
- [x] Banco de preguntas v1 en `backend/data/banco-preguntas.yaml`.

**Abiertas:**
- [ ] Revisión del contrato v0.2 por el frontend (swipe, juegos, FODA y becas).
- [ ] Ruta exacta de marcado de la Línea 113.
- [ ] Revisión a detalle de las propuestas aceptadas el 29-11.

## 12. Mejoras futuras (fuera del MVP)
- **Pesos dinámicos (etapa 2):** que los pesos se ajusten durante la conversación según lo que el estudiante hace (tarjetas que fija o descarta, contradicciones), no solo con los 3 dilemas. A esta edad los gustos cambian y muchos los descubren estudiando: un gusto declarado con poca seguridad debería pesar menos y ganar peso si se confirma. Para calibrarlo hacen falta datos del registro anónimo.
- **Ingresos y demanda laboral automáticos (etapa 2):** el MCP extractor de ADR 0004 descarga de la fuente oficial. Hay que verificar licencia, formato y vigencia de los datos antes de integrarlos.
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
- Nye et al. (2012) y Hastings et al. (2015): referencias completas en [`cruce-evidencia-diseno.md`](cruce-evidencia-diseno.md).
- Entrevista de construcción de carrera vs inventario de intereses: https://core.ac.uk/works/97095209
- Medios y aspiraciones (Gehrau et al., 2016): https://doi.org/10.1080/08838151.2016.1203319
- Aspiraciones de adolescentes (OCDE): https://www.edweek.org/ew/articles/2020/01/22/students-dream-jobs-out-of-sync-with.html
- Longitud del cuestionario y calidad de datos: https://www.iser.essex.ac.uk/wp-content/uploads/files/working-papers/iser/2010-36.pdf
- Mi Carrera (prensa oficial): https://www.elperuano.pe/noticia/299958-que-estudiar-el-mtpe-ofrece-orientacion-vocacional-gratuita-para-decidir-con-informacion
- INACAP (prensa): https://www.elmostrador.cl/agenda-pais/agenda-digital/2026/05/22/la-ia-gana-espacio-en-la-orientacion-vocacional-y-ya-suma-mas-de-470-mil-conversaciones/
- Chatbot Ecuador (351 estudiantes): https://doaj.org/article/a5ea5044ec3f46ebbc0e7c5aa8973197
- Línea 113 (MINSA): https://www.gob.pe/institucion/minsa/noticias/1445771-minsa-ofrece-atencion-gratuita-en-salud-mental-ante-casos-de-violencia-y-acoso-escolar
