# Especificación · Onboarding (fase 03)

> Estado: **completada (03.4).** Especificación 03.1, implementación 03.2 y persistencia 03.3; la evidencia de cada criterio está en `frontend-progress.md` (Cierre 03.4). Siguen abiertas las coordinaciones con backend de §11. Referencias: `api-contract.md` (v0.2), `backend/data/banco-preguntas.yaml` (S0), `design-system.md` y `plan-frontend.md`.

## 1. Objetivo y alcance

El onboarding lleva al estudiante desde el CTA «Empezar a explorar» de la Landing hasta el inicio de la orientación vocacional (fase 04). Tiene cuatro momentos:

1. Bienvenida de NEXI.
2. Privacidad y autonomía.
3. Selección de experiencia.
4. Transición a la orientación vocacional.

**Incluye:** navegación entre pasos, estado local, la elección de `modo`, accesibilidad, responsive y movimiento.

**No incluye:**
- Llamadas a la API ni la creación de sesiones: la sesión la crea el backend en el primer `POST /orientation/turn` (`session_id: null`), que corresponde a la fase 04.
- Preguntas vocacionales.
- Los modos familiares (fase 07).
- Los perfiles demo y el código de retorno (fase 08).

## 2. Restricciones

- **Zero-PII:** no se pide nombre, edad, DNI, correo, teléfono, colegio ni texto libre. El onboarding no tiene campos de texto.
- **Sin duplicar el backend:**
  - El paso 3 produce el valor `modo` del contrato. Al enviarlo en el primer turno, el backend omite `S0_modo`, así que esa pregunta no se repite.
  - El paso 2 es informativo y **no** sustituye a `S0_aviso`, que sigue siendo el reconocimiento que registra el backend (ver §11).
- **Sin inventar nada:** no hay endpoints, sesiones ni funciones familiares simuladas. Lo que no existe se muestra deshabilitado y con su motivo.
- **Orienta, no decide:** cada paso recuerda que el estudiante puede salir cuando quiera.

## 3. Momentos

| Paso | Ruta | NEXI | Contenido | Acciones |
|---|---|---|---|---|
| 1 · Bienvenida | `#/onboarding/bienvenida` | `bienvenida` | NEXI se presenta en un `ConversationBubble`. Explica qué hará la herramienta: preguntas breves y al menos 3 opciones, cada una con su porqué. Duración orientativa: no se indica hasta que el backend la confirme. | **Continuar** · Volver al inicio |
| 2 · Privacidad y autonomía | `#/onboarding/privacidad` | `acompañamiento` | Compromisos: sesión anónima, sin datos personales, el texto libre no se guarda, la IA no decide y se puede salir en cualquier momento. Reutiliza la misma fuente de texto que la sección Privacidad de la Landing. | **Entendido, continuar** · Atrás |
| 3 · Experiencia | `#/onboarding/experiencia` | `conversación` | Grupo de opción única (ver §5). | **Continuar** (deshabilitado sin selección) · Atrás |
| 4 · Transición | `#/onboarding/comenzar` | `descubrimiento` | Resumen de la elección y qué sigue: NEXI hará preguntas y el estudiante podrá salir cuando quiera. | **Comenzar orientación** · Cambiar experiencia |

- «Entendido» en el paso 2 marca el paso como visto. No es un consentimiento legal ni se envía al backend.
- «Comenzar orientación» solo se habilita cuando la fase 04 proporcione `onComplete(modo)`. Hasta entonces aparece deshabilitado con el texto «La orientación se habilita en la próxima fase», igual que el CTA de la Landing.

## 4. Navegación, retroceso y recarga

- **Rutas por hash** con el prefijo `#/`. Los hashes sin prefijo (`#como-funciona`) siguen siendo anclas de la Landing, y `#catalogo` sigue siendo solo de desarrollo.
- **Entrada:** el CTA de la Landing pasa `onStart`, que navega a `#/onboarding/bienvenida`.
- **Avance:** cada paso añade una entrada al historial, de modo que el botón Atrás del navegador vuelve al paso anterior.
- **Botón «Atrás» de la interfaz:** vuelve al paso anterior sin crear bucles de historial (usa `history.back()` si la entrada anterior es ese paso; si no, `replace`).
- **Salir:** el botón «Salir» del encabezado vuelve a la Landing (`#inicio`) y borra el estado del onboarding.
- **Guardas** (siempre con `replace`):
  - Una ruta desconocida lleva a `bienvenida`.
  - Entrar a `experiencia` sin haber visto `privacidad` lleva a `privacidad`.
  - Entrar a `comenzar` sin `modo` lleva a `experiencia`.
- **Recarga:** el paso sale del hash y el estado, de `sessionStorage` (§6). Se aplican las guardas.

## 5. Selección de experiencia

Grupo de opción única con una leyenda visible y ninguna opción preseleccionada. En 03.2 se implementó con `OptionCard` (`type="radio"`, inputs nativos dentro de un `fieldset`) en lugar de `RadioGroup` de HeroUI, porque ya ofrece tarjetas interactivas accesibles.

| Código (`modo`) | Etiqueta (de `S0_modo`) | Estado en fase 03 |
|---|---|---|
| `solo` | Solo yo | Disponible |
| `familia_vivo` | Con mi familia, ahora | Deshabilitada: «Próximamente: Modo Familia en desarrollo» |
| `familia_diferida` | Yo ahora y mi familia después | Deshabilitada: requiere código de retorno y persistencia (fases 07 y 08) |

- Las etiquetas y los códigos coinciden con `S0_modo`, sin códigos nuevos. Cuando exista OpenAPI, se tipan desde ahí.
- La disponibilidad se define en una constante local. Habilitar un modo familiar requiere que su fase esté cerrada; no basta con cambiar una bandera.

## 6. Estado y persistencia

- Estado: `{ v: 1, privacidadVista: boolean, modo: 'solo' | 'familia_vivo' | 'familia_diferida' | null }`. Con la disponibilidad actual, solo se restaura `solo`. Solo contiene códigos, nada identificable.
- Se guarda en `sessionStorage['nexora-onboarding']`: sobrevive a la recarga y se borra al cerrar la pestaña.
- **Lectura defensiva:** si la versión, la forma o el código no son válidos, se descarta el estado y se empieza en `bienvenida`.
- **Almacenamiento bloqueado:** el flujo funciona en memoria y la recarga vuelve a aplicar las guardas. No se muestra ningún error.
- **Limpieza:** al salir y al completar (`onComplete`). No se usa `localStorage`.
- **Implementación 03.3** (`features/onboarding/storage.ts`):
  - Validación en tiempo de ejecución. El JSON corrupto, un tipo inválido o una versión distinta de 1 se descartan y se borran.
  - Un `modo` desconocido o no disponible pasa a `null` y se conserva `privacidadVista`.
  - Solo se escriben `v`, `privacidadVista` y `modo`; los campos extra se descartan.
- **Cuándo se borra el estado:**
  - «Salir», la marca NEXORA AI y «Volver al inicio» en el paso 1.
  - El CTA de la Landing, que reinicia la experiencia.
  - Completar.
  - Volver a la Landing con el botón Atrás del navegador **no** lo borra: se puede regresar con Adelante.
- **Entrega a la fase 04:** `onComplete(inicio: InicioOrientacion)` con `{ modo }`. La fase 04 enviará `session_id: null` y `modo` en el primer turno.

## 7. Componentes y diseño

- **Componentes nuevos** en `features/onboarding/`:
  - `OnboardingPage`: rutas, guardas y estado.
  - `OnboardingStep`: diseño común con encabezado, NEXI, contenido y barra de acciones.
  - `ExperienceSelector`.
- **Reutiliza:**
  - HeroUI: `Button`, `RadioGroup`/`Radio`, `Card` y `ProgressBar` (con la etiqueta «Paso n de 4»).
  - `NexiAvatar`, `ConversationBubble`, `ThemeSelector compact` y `AndeanPattern`.
  - El fondo `.hero-gradient` en una versión atenuada y los tokens existentes, sin colores nuevos.
- **NEXI:** `NexiAvatar` mide 80 px. Si hace falta un tamaño mayor, se añade una prop `size` (`md` | `lg`) sin cambiar la prioridad visual personalizado > imagen > icono ni el fallback.
- **Encabezado:** la marca enlaza a la Landing; también incluye el botón «Salir» y el selector de tema.

## 8. Estados de interfaz

| Situación | Comportamiento |
|---|---|
| Sin selección en el paso 3 | «Continuar» deshabilitado, con el texto «Elige cómo quieres explorar» asociado mediante `aria-describedby` |
| Opción no disponible | Radio deshabilitado y motivo visible asociado; no puede recibir el foco |
| Asset de NEXI ausente o con error | El fallback actual de `NexiAvatar` (ícono) |
| `onComplete` ausente | CTA del paso 4 deshabilitado, con su explicación |
| Ruta inválida o estado corrupto | Guarda con `replace` a un paso válido |

No hay estados de carga ni de error de red, porque el onboarding no llama a la API.

## 9. Responsive, accesibilidad y movimiento

- **Responsive:**
  - Móvil (desde 320 px): una columna, NEXI con su burbuja arriba y acciones al final, con controles de al menos 44 px.
  - Escritorio (desde 1024 px): dos columnas, NEXI a la izquierda y contenido a la derecha.
  - Sin scroll horizontal y usable con zoom al 200 %.
- **Accesibilidad:**
  - Un `h1` por paso. Al cambiar de paso, el foco va al `h1` (`tabIndex={-1}`) y `document.title` pasa a «Paso n de 4 · {título} · NEXORA AI».
  - El enlace para saltar al contenido se conserva.
  - Se puede completar todo con teclado: Tab entre acciones y flechas dentro del grupo de opciones.
  - Las imágenes de NEXI son decorativas; el mensaje vive en el texto.
  - El progreso tiene un nombre accesible.
  - Contraste AA con los tokens existentes, comprobado con `check-contrast.mjs`.
- **Movimiento:**
  - Transición entre pasos con `AnimatePresence`: fundido y desplazamiento de 8 px en 250 ms.
  - Aparición de la burbuja como en `ConversationBubble`.
  - Sin bucles de flotación en el onboarding.
  - Con movimiento reducido, los cambios son instantáneos y no hay desplazamientos.

## 10. Decisión: sin React Router por ahora

Basta con ampliar el enrutado por hash que ya existe en `App`:

- Hay pocas vistas planas (Landing, cuatro pasos y el catálogo de desarrollo), sin parámetros, rutas anidadas ni carga de datos por ruta.
- El hash funciona en hosting estático sin reglas de reescritura y conserva el retroceso del navegador.
- Evita una dependencia más en el bundle.

**Revisar en la fase 04 o 06**, cuando aparezcan orientación, resultados, comparador, familia y retorno por código: rutas con parámetros, guardas por sesión y división del código. En ese momento se evaluaría React Router mediante un ADR.

## 11. Coordinaciones y pendientes

- **`S0_aviso`:** el contrato permite omitir `S0_modo` (enviando `modo`), pero no `S0_aviso`. Por eso la primera pregunta de la orientación volverá a ser el aviso de privacidad. Hay que acordar con backend si se acepta esa repetición (el paso 2 es solo informativo) o si se añade algo al contrato para saltar `S0_aviso`. Sin acuerdo, no se cambia el contrato.
- **Modos familiares:** pendientes de las fases 07 y 08 y del soporte confirmado.
- **Perfiles demo y código de retorno:** fase 08.
- Tipos de `modo` generados desde OpenAPI cuando se exporte.
- Revisión frontend del contrato v0.2 y consenso de NEXI, ambos pendientes.

## 12. Criterios de aceptación

1. El CTA «Empezar a explorar» de la Landing se habilita y lleva a `#/onboarding/bienvenida`, y el CTA final hace lo mismo.
2. Los cuatro pasos se muestran en orden con su estado de NEXI, su `h1`, el progreso «Paso n de 4» y un título de documento propio.
3. En todo el onboarding no hay campos de texto ni se pide información identificable.
4. El paso 3 solo permite elegir `solo`. Los modos familiares aparecen deshabilitados con su motivo y «Continuar» exige una selección.
5. Los códigos de `modo` coinciden con `S0_modo` y el contrato v0.2.
6. El retroceso del navegador y el botón «Atrás» vuelven al paso anterior sin bucles. «Salir» vuelve a la Landing y borra el estado.
7. Al recargar en cualquier paso se conserva el paso y la elección. Con almacenamiento bloqueado o estado corrupto, el flujo sigue funcionando.
8. Las guardas impiden llegar a `experiencia` sin ver la privacidad y a `comenzar` sin `modo`.
9. «Comenzar orientación» queda deshabilitado y explicado hasta que exista `onComplete`; con `onComplete`, entrega el `modo` y borra el estado.
10. No hay llamadas de red, dependencias nuevas ni cambios de backend o contrato.
11. Se puede completar con teclado, el foco se mueve al `h1` en cada paso, axe no reporta violaciones estructurales en ambos temas y el contraste AA se mantiene.
12. Con movimiento reducido no hay animaciones de desplazamiento ni escala.
13. El diseño funciona en 320 px, en escritorio y con zoom al 200 %, en ambos temas.
14. Pruebas focalizadas: orden de pasos, guardas, persistencia y lectura defensiva, retroceso, selector (solo `solo` habilitado), CTA según `onComplete`, foco y título, y axe en ambos temas. Además, lint, typecheck, build y `git diff --check`.
15. La revisión manual en navegador real queda registrada aparte de las pruebas automatizadas.
