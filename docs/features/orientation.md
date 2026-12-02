# Especificación · Experiencia vocacional (fase 04)

> **Estado:** especificación 04.1, pendiente de implementación.
> **Referencias:** `api-contract.md` (v0.2; manda `/openapi.json`), `logica-orientacion.md` (S0–S8 y protocolo de riesgo), `backend/data/banco-preguntas.yaml`, `features/onboarding.md` y `plan-frontend.md`. Los miniretos opcionales están en `features/challenges.md`.

## 1. Objetivo y principios

Llevar al estudiante desde «Comenzar orientación» hasta las recomendaciones (≥ 3, con su porqué), conversando con NEXI.

- **El backend decide qué preguntar y qué recomendar (ADR 0003).** El frontend dibuja la `pregunta` que llega según su `tipo` y envía códigos. No reordena ni filtra preguntas y no calcula puntajes ni recomendaciones.
- **Zero-PII:** solo se envía `message` en `texto_corto` y nunca se guarda en el cliente. No hay `localStorage` ni analítica.
- **Sin datos inventados:** se muestran los campos tal como llegan, con su `origen_dato`. Si falta un dato, se dice.
- **Evidencia:** no se presenta el flujo como validado ni las rutas como diagnóstico («a validar con un piloto»).

## 2. Aprobado frente a propuesto

| Elemento | Estado | Base |
|---|---|---|
| Endpoints `health`, `profiles`, `orientation/turn` y `orientation/resume`; los campos de request y response; los 9 tipos de pregunta; los errores 404, 409, 422 y 429 | **Aprobado** (contrato v0.2, aceptado por backend) | `api-contract.md` |
| Revisión frontend del contrato, sobre todo `swipe` | **Pendiente** | `frontend-progress.md` |
| Tipos TypeScript generados desde `docs/openapi.json` | **Pendiente**: falta exportar OpenAPI y aprobar el generador como dependencia de desarrollo | Contrato: los tipos «no se escriben a mano» |
| Repetición de `S0_aviso` tras el paso informativo del onboarding | **Pendiente de coordinación** | `onboarding.md` §11 |
| Ruta de marcado de las Líneas 113 y 100 | **Pendiente de verificación** antes de la demo | Contrato, `Aviso` |
| Retomar con `codigo_retorno` (pantalla y llamada a `resume`) | **Fase 08**: requiere persistencia en backend | Contrato |
| Comparador y vista detallada de recomendaciones | **Fase 06**. La fase 04 muestra tarjetas básicas | `plan-frontend.md` |
| Miniretos NEXI Challenges | **Propuesta**: fuera del contrato | `challenges.md` |

## 3. Transición desde el onboarding

1. `App` pasa `onComplete` a `OnboardingPage`. Al recibir `InicioOrientacion` (`{ modo }`), lo guarda **en memoria** y navega a `#/orientacion` con `push`.
2. `OrientationPage` envía el primer turno: `POST /orientation/turn` con `{ session_id: null, modo }`. Según el contrato, el backend omite `S0_modo` y devuelve la primera pregunta pendiente.
3. Si se llega a `#/orientacion` sin `InicioOrientacion` (enlace directo o recarga), una guarda redirige con `replace` a `#/onboarding/bienvenida`.
4. «Comenzar orientación» se habilita en la subfase 04.4, cuando exista el gateway HTTP. Mientras tanto sigue deshabilitado y explicado.

## 4. `S0_aviso` conforme al contrato

- `S0_aviso` llega como una `pregunta` más (`opcion_unica`, opción `entendido`). Se dibuja con el renderizador genérico y se responde con `codigos: ["entendido"]`.
- No se omite ni se responde automáticamente: el contrato no lo permite y el registro de consentimiento pertenece al backend.
- El texto del onboarding sigue diciendo que el aviso formal se confirma aquí. Mientras siga la coordinación pendiente, la repetición es intencional.

## 5. Arquitectura

```
features/orientation/
  OrientationPage.tsx        vista; carga diferida desde App
  model/
    vista.ts                 modelos de vista internos (no son tipos del contrato)
    adaptador.ts             contrato → vista (04.4, con tipos generados)
    estado.ts                reducer de la sesión de orientación
  gateway/
    OrientationGateway.ts    interfaz: iniciar(modo), responder(sessionId, cuerpo)
    httpGateway.ts           gateway real sobre shared/api/cliente.ts (04.4.5)
  ui/
    ConversationLog, StageProgress, QuestionRenderer, RiskNotice,
    RecommendationCards, LoadingNexi, ErrorPanel
  questions/                 un componente por tipo (9) + validación local
  fixtures/                  *.fixture.ts (solo desarrollo y pruebas)
shared/api/                  cliente base, errores y tipos generados (tipos.ts, 04.4)
```

- **Modelos de vista:** los componentes reciben tipos internos (`PreguntaVista`, `TurnoVista`, `RecomendacionVista`). El adaptador será el único que conozca la forma del contrato. Así se puede avanzar sin escribir a mano los tipos del contrato.
- **Gateway:** `OrientationPage` depende de la interfaz. En pruebas y en desarrollo se usa `FixtureGateway`; en producción, solo `HttpGateway`.
- **Router:** se mantiene el hash (`#/orientacion`). Se reevaluará React Router en la fase 06 (resultados, comparador y familia) mediante un ADR.
- **Carga diferida:**
  - `OrientationPage` y su feature se cargan con `React.lazy`.
  - `SwipeQuestion` y los miniretos van en chunks propios.
  - Los fixtures y la vista de desarrollo se importan solo bajo `import.meta.env.DEV` y no entran en el build de producción.

## 6. Estados y responsabilidades

Reducer `estado.ts`:

| Estado | Entra con | Muestra | Sale a |
|---|---|---|---|
| `iniciando` | Montaje con `modo` | NEXI `análisis` y un indicador «NEXI está preparando…» | `pregunta`, `error` |
| `pregunta` | Respuesta con `pregunta` | Mensaje de NEXI y renderizador | `enviando` |
| `enviando` | Envío de una respuesta | Respuesta bloqueada y NEXI «pensando» | `pregunta`, `aviso`, `listo`, `error` |
| `aviso` | `aviso` distinto de `null` | Panel de cuidado y la `pregunta` del protocolo | `pregunta`, `enviando` |
| `listo` | `status = ready` | Recomendaciones y, si llega, la `pregunta` de `feedback` (S5) | `enviando`, `cierre` |
| `error` | Fallo de red, 404, 409, 422, 429 o 5xx | `ErrorPanel` (ver §9) | Según el error |

- **Responsabilidades:**
  - Backend: flujo, textos, opciones y recomendaciones.
  - Reducer: transiciones, el último cuerpo enviado (para reintentar) y `session_id` en memoria.
  - Componentes: presentación y validación local de `min_selecciones` y `max_selecciones`. Esa validación es de experiencia, no de seguridad.
- **Recarga:** no existe un endpoint para leer el estado actual sin `codigo_retorno`, y guardar el perfil en el cliente va contra la minimización de datos. Por eso la sesión vive solo en memoria. Al recargar se muestra «La sesión no se puede recuperar en esta versión» con «Empezar de nuevo». Retomar sesiones llega en la fase 08.
- **Retroceso:** el contrato no permite deshacer turnos. Atrás del navegador sale a la Landing tras una confirmación («Perderás el avance de esta sesión»).

## 7. Interfaz

- **Disposición:**
  - Escritorio (desde 1024 px): NEXI a la izquierda, con la ilustración por estado. A la derecha, el registro de conversación y, debajo, el área interactiva fija.
  - Móvil: NEXI pequeño en el encabezado, conversación en el centro y área interactiva fija abajo, con controles de al menos 44 px.
  - Fondo `.hero-gradient` atenuado, patrón andino sutil y tokens existentes, como en el onboarding.
- **NEXI por estado** (`estado` S0–S8, presentación local):

  | Estado | Expresión |
  |---|---|
  | S0 | `bienvenida` |
  | S1–S3 | `conversación` |
  | S4 | `análisis` |
  | S5 | `descubrimiento` |
  | S6–S7 | `acompañamiento` |
  | S8 | `celebración` |
  | Pregunta `R_…` | `acompañamiento` |
- **Conversación:**
  - `agent_message` aparece en un `ConversationBubble` de NEXI.
  - La respuesta del estudiante aparece como burbuja «Tú» con las **etiquetas** elegidas. El texto de `texto_corto` se muestra solo durante la sesión y no se guarda.
  - El historial vive en memoria y se limita a la sesión.
- **Progreso** (dos indicadores, sin inventar porcentajes):
  - `ProgressBar` de HeroUI con `profile_completeness` y la etiqueta «Información reunida».
  - Etapa actual según `estado` en lenguaje simple: Inicio, Contexto, Explorar, Prioridades, Opciones, Ajustes, Familia, Cierre.

## 8. Renderizador de los nueve tipos

`QuestionRenderer` usa un `switch` exhaustivo sobre `tipo`. Un tipo desconocido muestra `ErrorPanel` («Esta pregunta no se puede mostrar») con «Reintentar». No se adivina un formato.

| `tipo` | Componente | Interacción y validación | Envía |
|---|---|---|---|
| `opcion_unica` | `SingleChoice` (`OptionCard` radio) | Una opción; Enviar se habilita al elegir | `codigos: [x]` |
| `opcion_multiple` | `MultiChoice` (`OptionCard` checkbox) | Entre `min_selecciones` y `max_selecciones`, con contador visible; al llegar al máximo se deshabilitan las demás | `codigos: [...]` |
| `escala_5` | `Scale5` (grupo de radios en fila, en columna en móvil) | Etiquetas de `opciones`, flechas del teclado | `codigos: ["1"…"5"]` |
| `rango_presupuesto` | `BudgetRange` (`OptionCard` radio) | Igual que `opcion_unica`; `no_se` visible | `codigos: [x]` |
| `notas_cursos` | `GradesTable` | Siete filas (cursos oficiales) con radios AD, A, B, C y «No sé»; tabla accesible en escritorio y tarjetas por curso en móvil | `valor: {codigo_curso: nota}` |
| `dilema` | `Dilemma` | Dos tarjetas grandes (A y B) y el botón «Me da igual» si llega la opción `igual`; teclado y lector de pantalla | `codigos: ["a" \| "b" \| "igual"]` |
| `texto_corto` | `ShortText` | Campo opcional de 1 a 500 caracteres, con contador y aviso fijo: «No escribas nombres, DNI, teléfono, correo ni colegio». No se guarda | `message` |
| `feedback` | `FeedbackCards` | Elegir una recomendación y un motivo de `opciones`; los motivos con `requiere_carrera = false` («Listo, sigamos») van aparte como botón que envía sin `career_id` y con el comentario opcional, igual que «Enviar». Tras un feedback aceptado que incorpora carreras, la tarjeta muestra el `agent_message` real y «Nueva» en esas carreras (`novedadS6`) | `codigos: [motivo]` y `career_id` |
| `swipe` | `SwipeDeck` (ver §8.1) | De una tarjeta a la vez; puede terminar sin elegir ninguna | `codigos: [me gustaron]` (puede ser `[]`) |

- **Común a todos:** `texto` va como encabezado (`h2`) que recibe el foco al llegar; `ayuda`, como descripción asociada.
- **Saltar:** con `permite_saltar`, se muestra «Saltar», que envía `codigos: []`.
- **Texto adicional:** con `permite_texto`, se muestra el `ShortText` opcional además de la opción elegida.
- **Cuerpo enviado:** la `Respuesta` lleva siempre el `pregunta_id` recibido.

### 8.1 Swipe accesible

- **Tres formas equivalentes:**
  - Gesto: arrastre horizontal con `drag` de Motion. Derecha es «Me gusta» e izquierda, «Paso».
  - Botones visibles «Paso» y «Me gusta», de al menos 44 px.
  - Teclado: ← y → cuando la tarjeta tiene el foco, y Enter o Espacio sobre los botones.
- **Durante el recorrido:** «Deshacer» la última decisión, progreso «Tarjeta n de N» y anuncio con `aria-live=polite` («Te gusta: Programar»).
- **Modo lista** («Ver todas como lista»): las mismas opciones como casillas. Es una alternativa completa para lectores de pantalla o para quien no quiera deslizar.
- **Al terminar:** un resumen de lo elegido con «Enviar» y «Revisar».
- **Movimiento reducido:** sin arrastre animado ni rotación; la tarjeta cambia con un fundido mínimo o al instante. El gesto sigue siendo opcional, nunca la única vía.
- **Contenido:** solo lo que traen `opciones` (`etiqueta` y `descripcion`). Sin imágenes, porque el contrato no las incluye.

### 8.2 Dilemas (S4)

Las dos tarjetas tienen el mismo peso visual y no hay una opción «correcta» ni preseleccionada. Las etiquetas son las de `opciones` (`banco-preguntas.yaml`, S4).

## 9. Carga, errores y reintentos

| Caso | Comportamiento |
|---|---|
| Esperando la respuesta | Indicador de NEXI (`aria-busy`) y controles bloqueados. A los 10 s: «Sigue pensando…». A los 30 s se cancela (`AbortController`) y pasa a error de red. Estos tiempos son valores por defecto del frontend y se pueden configurar |
| Red, tiempo agotado o 5xx | «No pudimos conectar». Reintentar reenvía el **mismo cuerpo**. Si después llega un 409, se usa `detalle` |
| 404 `sesion_no_encontrada` | «La sesión venció o se reinició el servidor». Ofrece «Empezar de nuevo», que vuelve a enviar el primer turno con el mismo `modo` |
| 409 `pregunta_desfasada` | Sin mostrar error: se dibuja la pregunta pendiente que trae `detalle` |
| 422 `validacion` | Se muestra el `mensaje` del backend y se conserva la selección para corregirla |
| 429 `demasiadas_solicitudes` | «Vamos muy rápido; espera un momento». Reintento manual |
| Fallo de la IA | No es un error para el frontend, según el contrato; se muestra el texto base que llegue |

Los mensajes siguen el formato `{ error: { codigo, mensaje, detalle } }`. Si el `mensaje` falta, se usa un texto propio en español.

## 10. Aviso de riesgo

- Si llega `aviso` (`tipo: riesgo`), la orientación se pausa. `RiskNotice` muestra `texto` y `lineas` (`nombre` y `descripcion`) con tono de cuidado y sin diagnóstico.
- No se añaden enlaces `tel:` hasta verificar la ruta de marcado.
- La `pregunta` del protocolo (seguir o «No quiero hablar de esto») se dibuja con el renderizador genérico.
- NEXI usa la expresión `acompañamiento`, sin animaciones llamativas.
- Nunca se guarda ni se registra nada en el cliente.

## 11. Recomendaciones (alcance de la fase 04)

- `RecommendationCards` muestra todas las recomendaciones (≥ 3) con:
  - `nombre`, `tipo`, `area` y `duracion_anios`.
  - El rango de pensión con su `origen_dato` visible.
  - `estado_economico` con texto y no solo color.
  - `por_que_encaja_estudiante`, `afinidades_detectadas` y `viabilidad_economica`.
  - `resumen_familia`, plegable.
- Si un campo llega vacío o como `null`: «Dato no disponible».
- `family_comparison_note` se muestra como nota, sin acciones familiares (fase 07).
- Si llega `codigo_retorno`, se muestra con «Copiar» y el texto «Guárdalo para volver». La pantalla para retomar llega en la fase 08.
- La comparación detallada se deja para la fase 06.

## 12. Fixtures y desarrollo sin backend

- Archivos `features/orientation/fixtures/*.fixture.ts`. Cada uno lleva `FIXTURE: no es un dato real` en un comentario y en un campo `__fixture: true` del modelo de vista.
- Contenido: copias de los ejemplos del contrato y del banco de preguntas (los 9 tipos, aviso, `ready` con 3 recomendaciones y cada error). Las recomendaciones de fixture usan los ejemplos del contrato y no inventan carreras ni cifras.
- `FixtureGateway` recorre un guion de fixtures. Solo se usa en pruebas y en `#/dev/orientacion`, que existe solo en desarrollo y lleva la etiqueta visible «Datos de ejemplo».
- El build de producción no incluye fixtures. Una prueba verifica que `HttpGateway` es el único gateway importado por la ruta de producción.

**Se puede desarrollar sin esperar al backend (04.2, 04.3 y 04.5 parcial):** diseño, modelos de vista, los 9 renderizadores con swipe y dilemas, reducer, estados de carga y error, `RiskNotice`, `RecommendationCards`, fixtures y pruebas. Los miniretos, aparte.

**Depende del backend o de un acuerdo:** tipos generados, adaptador, `HttpGateway`, habilitar el CTA del onboarding, verificar las Líneas 113 y 100, `S0_aviso` y la pantalla para retomar sesiones.

## 13. Accesibilidad y movimiento

- **Foco y anuncios:**
  - El registro de conversación usa `role="log"` y `aria-live="polite"`, y anuncia solo los mensajes nuevos de NEXI.
  - El foco pasa al `h2` de cada pregunta nueva.
  - `document.title` sigue el formato «Etapa · NEXORA AI».
- **Uso completo con teclado:** los grupos de opciones se recorren con flechas, el resto con Tab, y no hay trampas de foco.
- **Contraste:** AA con los tokens existentes; los estados no dependen solo del color.
- **Límites de tiempo:** no hay ninguno para responder; los tiempos de §9 solo afectan a la red.
- **Movimiento:** entrada de burbujas en 250 ms y transiciones de pregunta con fundido. Con movimiento reducido, todo es instantáneo y el swipe no se arrastra.

## 14. Subfases

| Subfase | Alcance | Depende del backend |
|---|---|---|
| 04.1 | Esta especificación y `challenges.md` | No |
| 04.2 | Diseño, modelos de vista, los 9 renderizadores (con swipe y dilemas) y fixtures; vista `#/dev/orientacion`. **Hecho.** `RiskNotice` y `RecommendationCards` pasan a 04.5: sin backend harían falta avisos y carreras inventados (el contrato trae solo una carrera de ejemplo) | No |
| 04.3 | Reducer, interfaz de gateway, `FixtureGateway`, carga, errores, reintentos y guarda de `#/orientacion`. **Hecho.** Sin sesión, `#/orientacion` muestra «No hay una sesión activa» con «Empezar de nuevo», en lugar de redirigir en silencio | No |
| 04.4 | OpenAPI exportado, tipos generados (con aprobación del generador), adaptador, `HttpGateway`, primer turno con `modo` y CTA habilitado | **Sí** |
| 04.5 | `RiskNotice`, `RecommendationCards`, `feedback` en S5, S6–S8 y `codigo_retorno` mostrado, con el backend real | Parcial |
| 04.6 | NEXI Challenges en local (`challenges.md`) | No; la integración sí |
| 04.7 | Cierre: recorrido integrado, revisión manual y criterios | Sí |

## 15. Criterios de aceptación

1. Desde el onboarding, «Comenzar orientación» entrega `{ modo }` y el primer turno envía `session_id: null` y ese `modo`. Sin `modo`, `#/orientacion` redirige con `replace`.
2. `S0_aviso` se muestra y se responde como `opcion_unica`, sin omitirlo ni responderlo automáticamente.
3. Los 9 tipos se dibujan y envían exactamente lo que indica el contrato. Un tipo desconocido muestra un error controlado.
4. Se respetan `min_selecciones`, `max_selecciones`, `permite_saltar` y `permite_texto`, y la `Respuesta` lleva el `pregunta_id` vigente.
5. El swipe se completa con gestos, con botones, con teclado y en modo lista, con «Deshacer» y anuncios; con movimiento reducido no hay arrastre animado.
6. Los dilemas se presentan sin sesgo visual ni preselección.
7. El 404, el 409, el 422, el 429, los fallos de red y el tiempo agotado se comportan según §9, y reintentar reenvía el mismo cuerpo.
8. Un `aviso` pausa la orientación y muestra el texto y las líneas, sin `tel:` sin verificar; siempre existe la salida «No quiero hablar de esto».
9. Con `ready` se muestran al menos 3 recomendaciones con su `origen_dato`, `estado_economico` en texto y «Dato no disponible» cuando falta algo, sin calcular ni reordenar nada.
10. No se guardan `message`, perfil ni `session_id` en almacenamiento; la recarga ofrece «Empezar de nuevo».
11. Los fixtures están identificados, solo existen en desarrollo y pruebas y no aparecen en el build de producción.
12. La feature y el swipe se cargan de forma diferida, sin aviso de chunk de más de 500 kB.
13. La experiencia se completa con teclado, axe no reporta violaciones estructurales en ambos temas, el contraste es AA y el diseño funciona en 320 px y con zoom al 200 %.
14. Hay pruebas focalizadas por renderizador, reducer, gateway, errores y guardas, además de lint, typecheck, build y `git diff --check`. La revisión manual se registra aparte.
15. No hay endpoints, campos, puntajes ni reglas de recomendación inventados.

## 16. Implementación local de avisos y resultados (04.5.3)
`TurnoVista` incorpora modelos internos de aviso y recomendaciones. `preguntaActiva` aplica la misma prioridad en Shell y controlador: con aviso solo admite la pregunta contractual R_ (sin feedback); con ready no conforme bloquea las preguntas. Un ready válido puede continuar con feedback u otra pregunta, sin cierre automático.
`RiskNotice` y `ResultadosPanel` reutilizan el controlador, renderizadores, cancelación y paneles de error. Foco al aviso/resultados/error, anuncios breves, NEXI en acompañamiento y salida local si falta la pregunta de protocolo. No se crean opciones de salida contractuales.
El recorrido simulado que acaba en ready vacío ahora muestra resultados ausentes, no éxito. Los fixtures negativos de `#/dev/recomendaciones` permanecen excluidos de producción. Ejemplos completos de aviso, tres recomendaciones reales y acuerdo de metadata de feedback siguen pendientes de Oscar. Detalle y límites en [recommendations.md §14](recommendations.md#14-avisos-y-estados-especiales-0453--30112026); 04.4 no se cierra.

## 17. Gateway vocacional real (04.4.5) · 02/12/2026

> **Completada:** validación manual 8/8 sin observaciones. 04.4 lleva cinco de ocho subfases aprobadas. El recorrido público sigue deshabilitado (`gatewayProduccion()` devuelve `null`).

- **`gateway/httpGateway.ts`** implementa `OrientationGateway` reutilizando el cliente HTTP (04.4.4), los tipos generados y los adaptadores puros (04.4.3). El controlador, los renderizadores y las validaciones de integridad no cambian.
  - `iniciar` envía `{ session_id: null, modo }`, o `{ session_id: null, current_profile }` para el perfil demo P01, sin `id` ni `ciudad`.
  - `responder` solo admite respuestas a la **última pregunta recibida** y construye el cuerpo con `solicitudDesdeRespuesta`. Si la respuesta no corresponde, devuelve un error local y no envía nada.
  - Conserva fuera del turno visible la nota familiar y el código de retorno (04.4.6–7).
- **Traducción de errores** (`ApiError` → `ErrorOrientacion`):

  | Caso | Resultado |
  |---|---|
  | 409 `pregunta_desfasada` | `pregunta_desfasada` sin pregunta reconstruida y con `preguntaPendienteId`. El gateway queda **bloqueado** hasta iniciar otra sesión, y no se pasa el mensaje del backend («Sigamos con la actual»), porque no hay continuación |
  | 409 con `detalle.turno` (6f275ba) | Extensión explícita y validada, no descrita en el OpenAPI (ver `frontend/contracts/README.md`). El turno vigente íntegro **de la misma sesión** se adopta tal cual: pregunta, etapa y resultados. Se retira la respuesta rechazada, no se añade historial y no se reintenta. `turnosRecibidos` aumenta para dibujar limpia la pregunta vigente. Si no hay turno válido, se mantiene el bloqueo |
  | 404 `sesion_no_encontrada` | `sesion_no_encontrada` |
  | 429 | `demasiadas_solicitudes` |
  | 400, 413 y 422 | `validacion` |
  | POST de respuesta sin confirmación: red, tiempo agotado, 5xx o 200 ilegible | **`incierto`** |
  | Mismo tipo de fallo en `iniciar` | `red` (reintento manual = nueva sesión) |

- **Controlador** (cambios mínimos):
  - Un 409 sin pregunta completa pasa a `fase: 'error'`, con el panel «Tu sesión se desincronizó…» y solo «Empezar de nuevo».
  - `incierto` muestra «No sabemos si tu última respuesta llegó…», sin «Reintentar».
  - `REINTENTAR` se ignora para `incierto` y `pregunta_desfasada`. Se conservan el `pendiente` y el `session_id` para la futura recuperación.
  - El recorrido simulado mantiene su 409 con pregunta completa.
- **Selecciones obsoletas:** `turnosRecibidos` aumenta solo con `EXITO`, y el renderizador usa `key = id:turnosRecibidos`. Una pregunta que repite su ID (`S6_feedback`) empieza limpia, mientras que un 409 o un 422 conservan la selección.
- **Tiempo:** manda el controlador (aviso a los 10 s y corte a los 30 s, que en un POST de respuesta se traduce en `incierto`). El cliente del gateway usa 35 s (`MARGEN_CLIENTE_MS`) solo como red de seguridad, sin carreras.
- **Laboratorio `#/dev/orientacion-real`**, solo en desarrollo:
  - Usa `VITE_API_BASE_URL` o, si falta, `http://127.0.0.1:8000`, y lo indica en pantalla.
  - Comprueba `GET /health` y ofrece «Nueva sesión» y «Perfil demo P01».
  - Muestra errores reales, sin fixtures ni respuestas simuladas.
  - No aparece en la navegación pública, no cambia la landing ni el CTA, y `gatewayProduccion()` sigue en `null`.
- **Pendiente (04.4.6–04.4.8):** recuperación tras un 409 y tras un envío incierto, reanudación, idempotencia, texto adicional, perfil y familia con datos reales, y activación.

## 18. Reanudación y restauración (04.4.6.1–04.4.6.2) · 02/12/2026

**Subdivisión de 04.4.6:**

| Subfase | Alcance | Estado |
|---|---|---|
| 04.4.6.1 | Reanudación con código de retorno | Implementada |
| 04.4.6.2 | Restauración del estado vocacional | Implementada |
| 04.4.6.3 | Recuperación ante 409 y envíos inciertos | Pendiente de coordinación contractual |
| 04.4.6.4 | Idempotencia, historial y texto adicional | Pendiente de coordinación contractual |

**Contrato** (OpenAPI `d301f24` y lectura del backend, sin modificarlo):
- **Solicitud:** `POST /orientation/resume` con `{ codigo_retorno }`, que sigue el patrón `^[A-HJ-NP-Z2-9]{6}$`.
- **Respuesta:** un `TurnoRespuesta` completo, que siempre incluye el `codigo_retorno` de la sesión.
- **Cuándo se genera el código:** en una pausa por riesgo («pausar»), en `S7_compartir` con «después», en `S8_siguiente_paso` con «guardar código» y en el modo `familia_diferida`.
- **Errores:** 404 `codigo_no_encontrado` («no existe o ya venció»; **no distingue** inexistente de vencido), 409 por conflicto de versión, 422 y 429 por IP. Vence a los 7 días y, en memoria, se pierde si el backend se reinicia.
- **Reanudar no es de solo lectura:** `preparar_retorno` puede reemplazar la cola por los **dilemas de familia** si la parte familiar está pendiente, y la sesión se guarda con una nueva versión. Comprobado en vivo: retomar tras «compartir después» continúa en `S7_familia_gusto_vs_facilidad`. La semántica familiar corresponde a 04.4.7; aquí esas preguntas se presentan como cualquier otra pregunta recibida.

**Implementación:**
- **`HttpGateway`, opción `inicioRetomar`:** `iniciar()` llama a `cliente.retomar()` en lugar de crear una sesión. Un código fuera del patrón no se envía. No hay reintento automático.
  - Errores: 404 `codigo_no_encontrado` → `codigo_no_encontrado` (panel con «Volver»); 429 → `demasiadas_solicitudes`; 400 y 422 → `validacion`.
  - Red, tiempo agotado, 409, 5xx o 200 ilegible → `reanudacion_incierta`. Reanudar no duplica respuestas, así que se admite un reintento **manual** con el mismo código.
  - Los bloqueos de 04.4.5 ante un 409 y ante `incierto` en respuestas no cambian.
- **Restauración:** el controlador existente adopta la sesión reanudada con `INICIAR` y `EXITO`. Así limpia el estado anterior, descarta respuestas tardías por `peticion` y cancela al desmontar. Restaura **solo lo devuelto**: `session_id`, etapa, pregunta pendiente, perfil, recomendaciones válidas, aviso y código. No se reconstruye la conversación previa ni las declaraciones del mapa: prioridades y preocupaciones quedan vacías.
- **`TurnoVista.codigoRetorno`:** lo llena el gateway solo si llega. `CodigoRetornoPanel` lo muestra con «Copiar código» (acción explícita y estado accesible); si no se puede copiar, pide anotarlo. Nunca se genera, persiste, registra ni incluye en URLs.
- **`RetomarForm` y `model/retorno.ts`:** campos HeroUI etiquetados, validación con el patrón exacto (solo se normalizan espacios y minúsculas), mensajes que no repiten el código y bloqueo de envíos duplicados.
- **`ErrorPanel`:** muestra la validación en fase de error, que antes quedaba sin texto sin una pregunta en pantalla, y ofrece «Volver» con un código inexistente.
- **Laboratorio `#/dev/orientacion-real`:** añade la sección «Retomar con código». Sigue siendo solo de desarrollo, sin fixtures y con producción desactivada.

**Reanudación repetida (verificación focalizada, 02/12/2026):**
- **Observado en `d301f24`:** dos reanudaciones consecutivas con el mismo código devolvieron cuerpos idénticos (mismo `session_id`, etapa, pregunta, recomendaciones, completitud y código). Es un **comportamiento observado, no idempotencia contractual**: el contrato v0.2 no la declara y `resume` es una operación que escribe.
- **Efectos secundarios de cada `resume`:** sube la versión de la sesión, **extiende el vencimiento 7 días** desde ese momento, reinicia la hora de envío de la pregunta (afecta a la métrica de latencia anónima), consume el límite por IP y, con un proveedor de IA, podría reformular el texto. No regenera recomendaciones ni el código.
- **Riesgo:** si la familia respondió **parte** de sus dilemas y luego se reanuda, `preparar_retorno` vuelve a poner la cola completa y **se repetirían preguntas familiares ya respondidas**. Hay que **preservar el progreso familiar desde el backend**, es decir, continuar solo con los dilemas pendientes.
- **Dependencias contractuales:** la idempotencia de `resume` corresponde a 04.4.6.4, y la continuidad del progreso familiar, a 04.4.7.
- **Decisión:** el reintento de una reanudación incierta sigue siendo **exclusivamente manual** y solo existe en el laboratorio. **El defecto de progreso familiar debe resolverse antes de activar públicamente el recorrido de reanudación familiar.**

**Bloqueos restantes:** 04.4.6.3 (sincronizar tras un 409 conociendo solo el ID, y confirmar o recuperar un envío incierto) y 04.4.6.4 (idempotencia de los POST, historial de conversación al reanudar y texto adicional) requieren acuerdo con el backend. La integración familiar es 04.4.7.
