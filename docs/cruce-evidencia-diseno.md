# Cruce: evidencia → diseño de NEXORA (v0.1)

Qué tomamos de cada estudio, en qué parte del flujo entra y qué tan fuerte es la evidencia. Complementa [`logica-orientacion.md`](logica-orientacion.md). El resumen corto está en [`notas-de-decision.md`](notas-de-decision.md).

## 0. "Validado" tiene dos sentidos

| Sentido | Qué significa | Quién lo tiene |
|---|---|---|
| **Mide bien** (psicométrico) | Expertos revisaron las preguntas, las respuestas son coherentes entre sí y a veces la estructura se confirmó con estadística. | CASM-83, EPEV, cuestionario de Lambayeque, CDDQ, escalas de autoeficacia |
| **Funciona** (impacto) | Se comparó un grupo que recibió la intervención con otro que no, y se midió qué pasó después. | Intervenciones de información (Perú, Chile, Rep. Dominicana, Colombia) y metaanálisis de intervenciones de carrera |

- Ninguno valida **nuestro** flujo.
- Si cambiamos la redacción o la escala de un cuestionario, su validación no pasa a nuestra versión. Por eso escribimos preguntas propias, inspiradas en sus dimensiones, sin copiar ítems.

## 1. Qué copiamos y de dónde

| # | Qué hace NEXORA | De dónde sale | Evidencia | Dónde entra |
|---|---|---|---|---|
| 1 | Cruzar gustos y capacidades con carreras | Lo que hacen Test Elige (Mi Carrera), SOVIO y CASM-83 | Metaanálisis de 60 estudios (sobre todo EE. UU.): el ajuste interés–carrera se relaciona con rendimiento y permanencia más que el interés solo (Nye et al., 2012) | S3 captura, S5 recomendación |
| 2 | Mostrar costo e ingreso de cada opción | Experimentos de información | Perú: deserción −1,8 pp a dos años y los alumnos subestimaban los retornos en 20–30 % (MineduLAB). Chile: los alumnos de menores ingresos bajaron 4,6 % su demanda por carreras de bajo retorno y permanecieron más. Rep. Dominicana: +0,20 a 0,35 años de estudio en cuatro años | S5 tarjetas, vector dinero |
| 3 | No basta informar si hay barreras: estados económicos y becas | Colombia (Bonilla et al.) | La charla no cambió matrícula ni puntajes; sí movió a algunos hacia universidades selectivas | Vector dinero (3 estados) |
| 4 | Respetar lo que no es dinero | Chile (Hastings et al.) | El efecto de la información se limita por preferencias no monetarias | Pesos por persona (dilemas) |
| 5 | Ejercicios escritos | 5 ingredientes (Brown y Ryan Krane, 2000) | Metaanálisis; funcionan mejor con 3 o más ingredientes juntos | Dilemas, resumen que se lleva |
| 6 | Interpretación y retroalimentación individual | Idem | Idem | "El porqué" de cada opción; feedback con motivo (S5–S6) |
| 7 | Información del mundo laboral | Idem | Idem | Catálogo + ingresos/demanda ([ADR 0004](adr/0004-etl-datos-laborales-mcp.md)) |
| 8 | Modelado (ver cómo deciden otros) | Idem | Idem | **No en v1**: no inventamos testimonios. Futuro: testimonios reales de fuentes oficiales |
| 9 | Construir apoyo | Idem | Idem | Modo familia, zona de acuerdo, resumen (S7) |
| 10 | Derivar a una persona | Whiston et al. (2017) | El apoyo de un orientador es un ingrediente clave; lo autoaplicado rinde menos | Cierre: SOVIO, tutor o psicólogo del colegio (S8) |
| 11 | Clasificar qué le cuesta al alumno | Gati: 10 dificultades | Taxonomía replicada en 7, 13 y 16 países; no en Perú | S2 rutas (sección 2) |
| 12 | Preguntar confianza al inicio y al final | Autoeficacia (escala de Taylor y Betz; adaptación española de Lozano, 2006) | Junto con autoestima explicó 38 % de la dificultad (Suiza y Francia). En Perú se midió en 5.º de secundaria (Chiclayo, n = 152; Lima Norte, n = 58, 15–17 años). Los metaanálisis encuentran efectos mayores en autoeficacia | S1 y S7 (antes y después) |
| 13 | Preguntar qué influye en su elección | EPEV (Arequipa, 4.º y 5.º de secundaria) | Mide bien (CFI .913), sin validez predictiva. Seis factores: fuentes de información, personalidad, autoeficacia e intereses, familia, profesionales y globalización, toma de decisiones | Vector contexto |
| 14 | Factores personales, de agencia y ambientales | Cuestionario de Lambayeque | Solo contenido y fiabilidad; piloto con 20 alumnos | Referencia |

## 2. Las 10 dificultades de Gati → nuestras rutas

En Rossier et al., la agrupación en 3 bloques solo encajó tras ajustar el modelo estadístico. Por eso ruteamos por dificultad y no por bloque.

| Bloque | Dificultad | Cómo lo diría un alumno | Ruta NEXORA |
|---|---|---|---|
| Falta de preparación | 1. Motivación | "Todavía no quiero pensar en eso" | Ruta corta + código de retorno |
| | 2. Indecisión general | "Me cuesta decidir cualquier cosa" | Exploración con pasos pequeños |
| | 3. Creencias poco realistas | "Tiene que existir la carrera perfecta" | Normalizar + Exploración |
| Falta de información | 4. Sobre el proceso | "No sé por dónde empezar" | Exploración guiada |
| | 5. Sobre mí | "No sé qué me gusta" | Exploración |
| | 6. Sobre carreras | "No sé qué hace un ingeniero industrial" | Información |
| | 7. Sobre cómo informarme | "No sé dónde averiguar" | Información + derivación |
| Información inconsistente | 8. Información poco confiable | "Me dicen cosas distintas" | Información con fuente visible |
| | 9. Conflictos internos | "Me gustan dos cosas" / "Me gusta, pero paga poco" | Dilemas |
| | 10. Conflictos externos | "Mi familia quiere otra cosa" | Conflicto + modo familia |

Agregamos lo que Gati no cubre y nuestro contexto sí: **dinero** ("no sé si me alcanza") → vector dinero.

## 3. Preguntas v1 que salen del cruce (redacción propia)

Todas con 5 botones etiquetados.

| Momento | Pregunta | Mide |
|---|---|---|
| S1 (antes) | "Hoy, ¿qué tan claro tienes qué estudiar?" | Certeza |
| S1 (antes) | "¿Qué tan capaz te sientes de elegir bien tu carrera?" | Confianza |
| S2 | "¿Qué es lo que más te complica ahora?" (elige hasta 2) | Ruta (sección 2) |
| S7 (después) | Las dos de S1 otra vez | Cambio |
| S7 (después) | "¿Conoces mejor tus opciones que al empezar?" | Información |

Opciones de S2: No sé qué me gusta · No conozco bien las carreras · No sé por dónde empezar · Me gustan varias y no me decido · Mi familia quiere otra cosa · No sé si me alcanza el dinero · Me da miedo equivocarme · Ya tengo una idea · Ahora no quiero pensar en esto.

## 4. Cómo medimos la eficacia

No podemos probar que eligió "la carrera correcta". Sí medimos señales de piloto:
- cambio en certeza y en confianza (antes y después);
- opciones consideradas (≥ 3) y guardadas;
- si completó el flujo y dónde abandonó (registro anónimo);
- motivos de la retroalimentación.

Frase para el pitch: **"Construcción propia basada en instrumentos existentes, lista para validar con un piloto."**

## 5. Lo que no sabemos

- No encontramos ningún estudio que valide un flujo adaptativo de orientación en Perú.
- Los experimentos con mejor evidencia en la región son de información (videos, charlas, datos), no cuestionarios ni chatbots, y midieron deserción, matrícula o permanencia.
- No encontramos una evaluación de impacto publicada de Mi Carrera / Test Elige.
- Los metaanálisis de intervenciones de carrera usan sobre todo datos de EE. UU.

## Referencias

- Bonilla, L., Bottan, N. L. y Ham, A. (2019). Information policies and higher education choices: Experimental evidence from Colombia. *Journal of Behavioral and Experimental Economics, 83*. Documento de trabajo: https://gobierno.uniandes.edu.co/documento-de-trabajo-no-50/
- Brown, S. D. y Ryan Krane, N. E. (2000); Brown, S. D. et al. (2003). Critical ingredients of career choice interventions. *Journal of Vocational Behavior, 62*, 411–428.
- Del Carpio Llamoc, G. et al. (2024). Construcción y validación de una escala para medir factores influyentes en la elección de la carrera profesional en adolescentes (EPEV). *Psicoespacios, 18*(33). https://doi.org/10.25057/21452776.1641
- Hastings, J., Neilson, C. y Zimmerman, S. (2015). The effects of earnings disclosure on college enrollment decisions. NBER WP 21300. https://www.nber.org/papers/w21300
- Jensen, R. (2010). The (perceived) returns to education and the demand for schooling. *Quarterly Journal of Economics, 125*(2), 515–548.
- Levin, N. et al. (2020). Testing the structure of the CDDQ across country, gender, age, and decision status. *Journal of Vocational Behavior, 116*, 103365.
- Lozano, S. (2006). Validación de un modelo de medida de la auto-eficacia en la toma de decisión de la carrera. *Revista de Investigación Educativa, 24*(2), 423–442.
- MineduLAB (2018). Decidiendo para un Futuro Mejor. https://www.minedu.gob.pe/minedulab/pdf/pb-decidiendo-para-un-futuro-mejor-final-2019.pdf
- Nye, C. D., Su, R., Rounds, J. y Drasgow, F. (2012). Vocational interests and performance. *Perspectives on Psychological Science, 7*(4), 384–403.
- Rossier, J. et al. (2022). Validation of a French version of the CDDQ. *Journal of Career Assessment*.
- Vicuña Peri, L. (1983; rev. 2010, 2014). Inventario de Intereses Vocacionales y Ocupacionales CASM-83.
- Whiston, S. C., Li, Y., Goodrich Mitts, N. y Wright, L. (2017). Effectiveness of career choice interventions: A meta-analytic replication and extension. *Journal of Vocational Behavior, 100*.
- Cuestionario de Lambayeque (2026). *Areté, 12*(23). https://doi.org/10.55560/arete.2026.23.12.5
- Test Elige (Mi Carrera, MTPE): 48 preguntas sobre intereses y aptitudes; no publica su modelo teórico. Fuente: La República (28-11-2024).
