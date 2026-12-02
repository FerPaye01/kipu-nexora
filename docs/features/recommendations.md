# Especificación · Resultados vocacionales (04.5)

> **Estado:** **04.5 cerrada localmente el 30/11/2026** (§16): 04.5.1 especificación, 04.5.2 tarjeta (§13), 04.5.3 avisos y estados especiales (§14), 04.5.4 recursos visuales (§11.1) y 04.5.5 NEXI Challenges bajo resultados (§15). 04.4 y la integración real siguen pendientes del backend.
> Fuentes: [contrato v0.2](../api-contract.md), [contexto estratégico](../spec-master.md), [orientación](orientation.md), [Challenges](challenges.md) y [progreso](../frontend-progress.md). Este documento no modifica el contrato.

## 1. Objetivo y alcance
Presentar las alternativas entregadas por el backend con razones comprensibles y datos comparables para estudiantes y familias. Orientar, nunca decidir: sin «mejor carrera», ranking, porcentajes de afinidad, puntuaciones o inferencias profesionales.

04.5 comprende resultados básicos, avisos de riesgo, feedback contractual y visualización del código de retorno. El comparador detallado pertenece a fase 06; Modo Familia a 07; retomar sesiones mediante API a 08. No implementar lógica de recomendación, endpoints, FODA, becas ni datos laborales adicionales.

## 2. Confirmado, propuesto y dependiente
| Categoría | Contenido |
|---|---|
| Confirmado por v0.2 | Con status ready, al menos tres carreras del catálogo; procedencia, explicación y estado económico; pregunta de feedback puede coexistir; aviso pausa orientación; nota familiar y código de retorno pueden ser null |
| Confirmado por especificaciones frontend | Mostrar todas las alternativas en el orden recibido, sin filtrar o recalcular; datos ausentes explícitos; modelos de vista separados del transporte; sesión en memoria |
| Propuesta visual 04.5 | Encabezado «Caminos para explorar», tarjetas de igual jerarquía, datos comparables y sección familiar plegable; distribución adaptable descrita en §8 |
| Propuesta condicionada | Selector opcional de Challenges bajo resultados; no forma parte de v0.2 ni autoriza inclusión en producción |
| Dependencias backend | Turnos reales, esquemas Pydantic/OpenAPI, datos de al menos tres carreras y errores estructurados; revisión de swipe, feedback y S0_aviso |

Auditoría 04.4.0: origin/main en 0f5b4b9; origin/feat/agent-core en 1617a51 solo implementa GET /api/v1/health. No hay rutas de orientación, modelos de sus turnos ni exportación docs/openapi.json. Son hallazgos de esa auditoría, no una nueva consulta remota de este bloque. Frontend de referencia: 23db58a.

## 3. Entrada y prioridad de estados
1. Si llega aviso de riesgo, priorizar RiskNotice, pausar feedback ordinario y ocultar el acceso a Challenges. Renderizar la pregunta de seguridad del backend; no inventar respuestas ni continuar automáticamente.
2. Sin aviso, status questioning mantiene la experiencia de preguntas, no abre resultados ni reutiliza recomendaciones anteriores como actuales.
3. Con status ready y lista válida de al menos tres alternativas distintas por career_id, mostrar todas, en el orden recibido. No crear ni repetir carreras para completar el mínimo.
4. Con ready vacío, menos de tres alternativas, identificadores duplicados/ausentes o estructura esencial ilegible: estado «No pudimos mostrar todas tus alternativas». No presentarlo como éxito, no deduplicar silenciosamente ni fabricar un resultado. No habilitar Challenges o feedback sobre esa respuesta inválida.
5. Datos descriptivos parciales en una alternativa identificable: mostrar la tarjeta con faltantes explícitos (§5). Si falta origen_dato, explicación o estado_economico, señalar resultado incompleto; no dar por cumplida la invariante contractual aunque haya tres tarjetas.
6. Durante una petición, controles bloqueados y anuncio de carga. Los resultados anteriores, si se conservan visualmente, deben distinguirse como anteriores y quedar sin acciones; el nuevo turno aceptado manda.

La recuperación reutiliza el controlador/gateway de orientación: red/5xx/tiempo agotado permiten reintentar el mismo cuerpo; 404 ofrece empezar de nuevo; 409 actualiza pregunta pendiente; 422 conserva selección y muestra mensaje; 429 ofrece reintento manual. El esquema concreto de detalle para 409 depende de Oscar. Una respuesta ready inválida no provoca bucles de POST automáticos; ofrecer explicación y reinicio, y definir recuperación adicional al confirmar backend.

## 4. Trazabilidad de contenido: solo campos documentados
Los campos de Recomendacion se documentan en §Recomendacion y en el ejemplo ready de v0.2. No inferir opcionalidad formal del ejemplo: la nulabilidad y tipos definitivos vendrán de OpenAPI.

| Fuente contractual | Presentación |
|---|---|
| agent_message | Mensaje de NEXI, sin reformular la explicación como diagnóstico |
| recommendations[].career_id | Identidad interna y referencia para feedback; no es puntuación |
| nombre, tipo, area | Título y clasificación entregada |
| duracion_anios | Duración expresada en años; sin inferir semestres ni modalidad |
| pension_min_soles, pension_max_soles | Rango referencial en soles; no calcular inversión total ni garantía de gratuidad |
| origen_dato | Procedencia visible; conservar el valor recibido sin atribuir fuentes no entregadas |
| estado_economico | Texto según los tres valores documentados: privada alcanzable, pública o beca, sin ruta pública |
| viabilidad_economica | Explicación económica tal como llega |
| afinidades_detectadas | Lista textual de coincidencias descritas por backend, sin pesos ni porcentajes |
| por_que_encaja_estudiante | Razón personalizada «Por qué aparece entre tus opciones» |
| resumen_familia.inversion_estimada | Texto referencial para familia, sin reemplazarlo con cálculos |
| resumen_familia.requisitos | Requisitos documentados |
| resumen_familia.salidas_laborales | Salidas laborales listadas; única base aquí para perspectivas laborales |
| resumen_familia.alerta_o_consejo | Consejo recibido, sin ampliaciones |
| family_comparison_note | Nota común, sin activar comparador o Modo Familia |
| codigo_retorno | Si existe, mostrar «Guárdalo para volver» y Copiar; sin prometer recuperación disponible en esta versión |
| pregunta | Renderizador existente, incluso feedback junto a ready; responder solo códigos vigentes |
| aviso.tipo, aviso.texto, aviso.lineas[].nombre/descripcion | Aviso de seguridad y recursos tal como llegan |
| estado, profile_completeness | Etapa y completitud del flujo, nunca afinidad vocacional ni confianza de la recomendación |

No hay campos contractuales para salario, demanda, empleabilidad porcentual, instituciones, enlaces de postulación o probabilidades: no mostrarlos como datos disponibles. No convertir salidas_laborales en una promesa de empleo. No exponer updated_profile íntegro ni session_id en pantalla o almacenamiento.

## 5. Ausencias y valores especiales
- null, cadena vacía o campo descriptivo ausente: «Dato no disponible» junto a su etiqueta. Lista vacía: mismo tratamiento; no inferir «ninguno».
- El cero es un valor, no ausencia. Una pensión mínima 0 no significa beca concedida ni costo total cero.
- Si falta un extremo del rango, mostrar el extremo recibido con su etiqueta y el faltante explícito; no construir un rango completo ni extrapolar.
- Números negativos, no finitos, duración no positiva o mínimo mayor que máximo: no corregir ni intercambiar valores; señalar dato no disponible/inconsistente. Confirmar reglas de esquema con backend.
- Estado económico desconocido: «Estado económico no disponible», sin inferirlo del presupuesto.
- Resumen familiar inexistente: indicar ausencia del resumen; si es parcial, conservar campos presentes y marcar faltantes.
- Ausencia de family_comparison_note o codigo_retorno, ambos opcionales: no crear nota o código ni botones inactivos sin propósito.
- Propuesta local de tolerancia, no relajación del contrato: casos incompletos deben quedar diferenciados de una respuesta válida.

## 6. Seguridad, feedback y continuidad
RiskNotice prioriza aviso.texto y sus líneas con nombre/descripcion. No diagnostica ni añade mensajes clínicos, teléfonos o enlaces tel: inventados. La ruta de marcado sigue pendiente de verificación, sin enlaces activos hasta entonces. Si falta pregunta de salida del protocolo, no fabricarla: indicar que no se puede continuar y permitir salir/reiniciar la experiencia local.

Feedback usa pregunta vigente y career_id de las recomendaciones; «Listo, sigamos» no exige carrera según el contrato. La regla por opción equivalente a requiereCarrera no es un campo API confirmado: acordar su representación con Oscar; no asumirla ni enviar ese campo.

S6–S8 continúan únicamente con preguntas/estado entregados; ready no significa cierre automático. Copiar código debe anunciar éxito o fallo y permitir selección manual; no persistirlo ni implementar resume en 04.5. No registrar respuestas, perfiles o códigos en logs/analítica.

## 7. Modelos de presentación y arquitectura propuesta
Conservar features/orientation, con UI de resultados y modelos de vista propios. Compartir solo UI reutilizable; no crear un segundo gateway en features/carreras.

| Modelo interno propuesto | Responsabilidad y origen |
|---|---|
| RecomendacionVista | Identidad, nombre/clasificación, duración, costos, procedencia, razones y resumen familiar derivados exclusivamente de §4; ausencia representable sin inventar valores |
| ResultadosVista | Lista ordenada, mensaje NEXI, nota familiar y código de retorno; condición local de integridad para separar resultado válido/incompleto |
| AvisoVista | Texto y líneas del aviso, separado de la pregunta ya representada por PreguntaVista |
| EstadoPresentacion | Carga, error o respuesta incompleta; expansión familiar y foco son estado local, no campos API |

No son DTO, no se serializan ni amplían solicitudes. El adaptador de 04.4 será el único puente con tipos generados; convierte nombres y formatos, preserva orden/identidad, no calcula afinidad ni decisiones económicas. Evitar duplicar PreguntaVista, TurnoVista y el controlador existente; su ampliación se implementará tras autorizar el bloque correspondiente.

## 8. Propuesta visual y accesibilidad
- Encabezado único y mensaje de autonomía; cada carrera en article con encabezado propio y misma jerarquía. Sin medallas, primera opción destacada o selección inicial.
- Datos comparables visibles; resumen familiar plegable accesible, sin esconder la procedencia o razón principal.
- Una columna en 320 px, dos o tres cuando haya espacio; sin carrusel obligatorio ni desplazamiento horizontal. Zoom 200 %, textos largos y nombres reales no deben recortarse.
- Tokens semánticos existentes para ambos temas, contraste AA y etiquetas textuales para estados económicos. Teclado completo, foco visible y objetivos táctiles ≥44 px.
- Al llegar resultados, enfocar encabezado una vez y anunciar disponibilidad brevemente; no anunciar todas las tarjetas repetidamente. Mantener foco al plegar o copiar.
- Motion solo para aparición discreta; prefers-reduced-motion elimina desplazamientos y transiciones. Carga diferida de resultados y de Challenges por separado; fallback accesible sin retener acceso a las recomendaciones.
- Sin imágenes de profesiones o gráficos cuantitativos que aparenten evidencia no suministrada.

## 9. Fixtures sin inventar carreras
Solo desarrollo/pruebas, marcados «FIXTURE: no es un dato real» y __fixture en el modelo interno; nunca añadir esa marca a un payload API. Exclusión del build de producción y separación de FixtureGateway/HttpGateway obligatorias.

| Caso | Fuente y clasificación |
|---|---|
| Tarjeta individual | Copiar literalmente la única recomendación documentada, C27, para probar el componente; no presentarla como turno ready completo |
| Tarjeta con ausencias | Variantes negativas del ejemplo C27 que omiten datos para probar tolerancia; no declararlas respuestas conformes ni datos oficiales nuevos |
| Ready válido, ≥3 alternativas | Pendiente de ejemplo completo aprobado por Oscar con tres carreras distintas; no duplicar C27, cambiar su ID ni inventar razones para otras carreras |
| Ready vacío, insuficiente o duplicado | Pruebas negativas explícitas; nunca resultado válido de producción |
| Seguridad | Estructura documentada; ejemplo de contenido completo de aviso y pregunta pendiente de backend. Pruebas de composición sin hacer pasar mensajes inventados por avisos oficiales |
| Error/carga | Estados internos de UI y códigos documentados, sin suponer estructura no definida de detalle |
| Challenges | Mantener datos locales ficticios de los retos separados de recomendaciones; no son datos profesionales |

El ejemplo ready del contrato abrevia updated_profile y solo incluye una de ≥3 carreras: no es una respuesta JSON completa lista para validar como DTO. El ready vacío del FixtureGateway actual es una terminación de simulación, no evidencia de conformidad ni un fixture positivo de resultados. La solicitud de fixtures «ready con 3 recomendaciones» en orientation.md permanece pendiente; este documento explicita el bloqueo, no lo elude.

## 10. Selector opcional de NEXI Challenges
Propuesta: debajo de recomendaciones válidas, nunca antes ni como requisito, tarjeta «NEXI Challenges · Prueba un minireto (opcional)» y «Es solo para explorar. No cambia tus opciones». No aparece durante riesgo, carga o resultados incompletos.

Entrada carga ChallengesHub/retos de forma diferida. Salir devuelve a recomendaciones conservadas en memoria, orden y expansión, y restaura foco al disparador. No enviar otro turno ni recalcular recomendaciones por completar/abandonar un reto.

Reutilizar LocalChallengesAdapter, sin red, texto libre, identificadores de sesión ni persistencia. No transferir reflexión a current_profile, message o respuesta. Conforme a challenges.md §7, los retos siguen solo en desarrollo y excluidos de producción hasta acordar la integración. Diseñar el selector no autoriza cambiar esa restricción ni crea un endpoint; coordinar con equipo/Oscar el acuerdo y alcance de habilitación.

## 11. Entregas y criterios de aceptación
1. 04.5.1 cierra solo esta especificación; no cierra 04.4, 04.5 ni fase 04.
2. Tras autorización, construir UI/modelos de presentación y pruebas aisladas con datos permitidos en §9; no activar el CTA ni fixtures en producción.
3. Con backend y OpenAPI disponibles, validar adaptador, turnos reales y al menos tres alternativas distintas, sin ordenación ni datos inventados.
4. Probar ausencias, cero, rango parcial/inconsistente, lista insuficiente/duplicada, estado económico desconocido y aviso prioritario.
5. Probar feedback con/sin carrera según reglas confirmadas, continuidad S6–S8, errores 404/409/422/429 y código de retorno/copia fallida.
6. Probar selector opcional, salida sin pérdida de resultados/foco y ninguna llamada de red por retos; producción permanece excluida hasta el acuerdo.
7. Pruebas de teclado, axe estructural en ambos temas, contraste y movimiento reducido; revisión manual separada en móvil/zoom/lector.
8. Lint, typecheck, build y diff-check al implementar; verificar carga diferida y ausencia de fixtures en producción. No atribuir ejecución de estas pruebas a 04.5.1.

## 11.1 Hoja de ruta de 04.5 (actualizada el 30/11/2026)

| Subfase | Alcance | Estado |
|---|---|---|
| 04.5.1 | Especificación | Hecha |
| 04.5.2 | Tarjeta de recomendación aislada | Hecha (conformidad visual 9/9) |
| 04.5.3 | Avisos y estados especiales | Hecha (conformidad visual 9/9) |
| 04.5.4 | **Recursos visuales de carreras.** 04.5.4.1: catálogo documental y manifiesto tipado (`docs/features/carrera-assets.md`). Piloto: 6 ilustraciones integradas en `RecommendationCard` mediante `CarreraImagen`, con fallback por área y genérico | **Hecha** (conformidad manual 10/10). Las 34 ilustraciones restantes son trabajo delegado no bloqueante: se incorporan con su nombre del manifiesto, sin cambiar código |
| 04.5.5 | **Incorporación de NEXI Challenges** bajo resultados válidos (§10), sin red y sujeta al acuerdo de `challenges.md` §7 | **Hecha en desarrollo** (§15); excluida de producción hasta el acuerdo |

Siguen pendientes la nota familiar, el código de retorno y la validación integral de 04.5.

## 15. NEXI Challenges bajo resultados 04.5.5 · 30/11/2026

- **`features/juegos/RetosEnResultados.tsx`:** selector opcional con NEXI (`descubrimiento`), los tres retos del catálogo existente y el mensaje «jugar no modifica tus recomendaciones ni mide tus capacidades».
  - «Ver retos» despliega en el mismo lugar el `ChallengesHub` de 04.6, sin duplicar retos, reflexión ni flujo. El hub y cada reto se cargan de forma diferida.
  - «Cerrar retos y volver a mis opciones» lo pliega y devuelve el foco al disparador.
  - Dentro del hub se gestionan, como en 04.6, la finalización, el abandono, la repetición («Ver otros retos») y la reflexión. Reabrir empieza desde el selector.
- **`ResultadosPanel`:** monta el selector **solo** cuando `integridadResultados` es `validos`. Los estados ausentes, inválidos e incompletos salen antes, y el aviso de riesgo sustituye al panel, así que tiene prioridad.
- **Conservación:** el selector no desmonta las tarjetas, el historial ni la pregunta pendiente. Mientras se espera la respuesta de un envío, «Ver retos» está deshabilitado.
- **Sin efecto en la orientación:** jugar no envía turnos ni llama a `fetch` y no persiste nada. El adaptador sigue siendo local, y no hay puntajes ni diagnósticos.
- **Acceso:** la importación diferida está condicionada a `import.meta.env.DEV`, así que en producción no se incluye (`challenges.md` §7) hasta acordar la integración real.
- **Limitación:** no hay un ready válido aprobado, es decir, con al menos tres carreras completas; el contrato solo documenta C27. Por eso:
  - El laboratorio (`#/dev/recomendaciones` → «NEXI Challenges bajo resultados») muestra la composición aislada, con una nota explícita.
  - La integración se prueba con las sondas estructurales `test-a/b/c`, que solo existen en las pruebas y no se presentan como carreras.
  - No se relajaron las invariantes.

## 16. Cierre local de 04.5 · 30/11/2026

04.5 queda cerrada en local: 04.5.1 a 04.5.5, con 40/40 comprobaciones manuales (9 + 9 + 10 + 12) y 203/203 pruebas automatizadas.
- **Pendientes no bloqueantes:** las 34 ilustraciones de carreras restantes (delegadas).
- **Pendientes del backend:** 04.4 e integración real, con ready y aviso reales, OpenAPI, metadata de feedback, nota familiar y código de retorno con datos reales. También la habilitación de NEXI Challenges en producción, que requiere un acuerdo contractual.

## 12. Coordinación que desbloquea integración
Oscar debe publicar rutas de orientación, esquemas/exportación OpenAPI y ejemplos completos de ready/aviso/errores. Acordar nulabilidad, 409.detalle, feedback, S0_aviso y revisión de swipe; configurar CORS para el origen real y unificar la variable pública de URL. Aprobar el generador de tipos antes de instalarlo. El contrato v0.2 sigue pendiente de revisión frontend.

NEXI Challenges está cerrado localmente en 04.6, no integrado. Su selector y cualquier futuro transporte requieren el acuerdo descrito; no bloquean mostrar resultados reales cuando la API sí esté disponible.

## 13. Implementación aislada 04.5.2 · 30/11/2026
- Implementados `RecommendationsHeader`, `RecommendationCard` y `RecomendacionVista` dentro de `features/orientation`. El modelo es interno, sin DTO, adaptador HTTP ni tipos contractuales manuales.
- Ruta diferida `#/dev/recomendaciones`, protegida por `import.meta.env.DEV`: muestra una sola tarjeta, identificada como fixture; variantes documentada, parcial y ausente. No construye un turno ni un estado ready.
- Revisión acotada de `backend/data/manantial-carreras.csv` (cabecera y C27): incluye duración, pensiones referenciales, requisitos, intereses y salidas laborales. No aporta explicaciones personalizadas, afinidades por estudiante ni estado/viabilidad económica por presupuesto. No permite construir por sí solo fixtures completos de recomendaciones.
- `fixtures/recomendacion.fixture.ts` transcribe exclusivamente C27 del ejemplo ready de v0.2, incluida su explicación. El CSV confirma sus datos descriptivos, duración 3 y rango 0–900; los textos personalizados proceden del contrato, nunca de inferencias del CSV. No se añaden carreras ni se duplica C27.
- Razón destacada, afinidades, duración, requisitos, pensión mínima/máxima, estado/viabilidad económica, salidas laborales, resumen familiar desplegable y origen literal. No se crean enlaces de fuentes inexistentes, sueldos, demanda, puntuaciones ni porcentajes.
- Ausencias/null/vacíos explícitos; cero válido, números no finitos/negativos y duración cero rechazados; rango invertido señalado sin corregirlo. Estado económico desconocido muestra fallback.
- HeroUI Card, tokens compartidos, Lucide decorativo y entrada Motion desactivada con movimiento reducido. Una columna móvil y detalles en dos columnas desde sm; controles de al menos 44px, foco global y encabezados semánticos. Ambos temas.
- Pruebas de renderizado, ausencias, importes, estados económicos, foco del resumen, desplegado y selector de variantes; axe en ambos temas. jsdom comprueba foco y activación por clic del summary nativo; Enter y presentación responsive requieren revisión manual en navegador.
- No incluye avisos de riesgo, comparador, Recharts, selector Challenges ni integración. 04.4 sigue abierta y bloqueada; la pantalla de resultados ready completa sigue pendiente.

## 14. Avisos y estados especiales 04.5.3 · 30/11/2026
- `AvisoVista` y `TurnoVista.recomendaciones/aviso` son modelos internos derivados de campos documentados; no son DTO ni reemplazan OpenAPI. `RiskNotice` muestra texto y recursos recibidos, sin diagnósticos, clasificaciones, enlaces de marcado ni contenido clínico añadido.
- Prioridad compartida por UI y controlador: aviso → solo pregunta vigente con prefijo contractual `R_` y tipo distinto de feedback; sin esa pregunta, salida local que limpia/cancela la sesión. NEXI pasa a acompañamiento. No se fabrica «No quiero hablar de esto»: debe venir entre las opciones del backend.
- `integridadResultados` distingue ausentes, inválidos, incompletos y válidos. Exige al menos tres identidades distintas y los campos esenciales (nombre, origen, explicación y estado económico reconocido); detecta estructura ilegible. Valida integridad de presentación, nunca pertenencia al catálogo ni afinidad (autoridad backend).
- Un ready no conforme oculta tarjetas y preguntas, anuncia el problema y ofrece reinicio manual por el controlador existente. No se reenvía automáticamente ni se deduplican carreras. Los datos descriptivos ausentes en listas conformes conservan los fallbacks de la tarjeta.
- Ready no equivale a cierre: puede mantener feedback u otra pregunta recibida. El feedback usa las identidades del mismo turno; el controlador rechaza carreras ajenas. La metadata interna `requiereCarrera` debe estar confirmada; si falta, se bloquea ese motivo sin inferirlo ni enviarlo como campo API. Sigue pendiente acordar su adaptación con Oscar.
- Recuperación reutiliza 404/409/422/429, cancelación, tiempos y reintento del mismo cuerpo. Error deshabilita respuestas; la espera conserva resultados identificados como anteriores, sin posibilidad de envío.
- Encabezados enfocados al cambiar de turno, panel de error enfocable y anuncios breves; la carga diferida de resultados restaura el foco al terminar. Sin movimiento añadido en avisos; tarjetas respetan movimiento reducido. Tokens de ambos temas, texto adaptable y controles de 44px.
- `#/dev/recomendaciones` amplía los casos negativos: ready vacío/insuficiente/duplicado, feedback bloqueado y aviso sin texto/recursos/pregunta. No son respuestas conformes. No se inventa un aviso oficial ni un ready positivo con carreras nuevas.
- Las pruebas de unidad usan identidades abstractas `test-*` para comprobar composición y feedback con una lista estructuralmente válida: no representan carreras, datos profesionales ni fixtures de desarrollo. C27 continúa siendo el único ejemplo profesional.
- Pendientes: ejemplos backend completos de aviso y ready, acuerdo de feedback, OpenAPI e integración 04.4. Sin HTTP, comparador ni Challenges en resultados.

Validación 04.5.3: 180/180 pruebas con un proceso (21 nuevas); lint, typecheck, build, 54 pares AA y diff-check correctos. Los tres timeouts iniciales y el comando de repetición se registran en frontend-progress.md. Revisión visual de 04.5.3 pendiente; la conformidad manual 9/9 corresponde a 04.5.2.
