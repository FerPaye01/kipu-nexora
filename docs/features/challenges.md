# Especificación · NEXI Challenges (propuesta, fase 04.6)

> **Estado: 04.6 cerrada como implementación local validada (04.6.5).** Los tres retos funcionan en local, en `#/dev/retos`, y quedan **fuera del build de producción** hasta acordar la integración. Siguen pendientes la integración en la orientación (depende de 04.5) y cualquier integración con backend (requiere acuerdo contractual).

> **Estado:** **propuesta pendiente de backend.** Los miniretos no forman parte del contrato v0.2 ni del flujo S0–S8. Se pueden construir y ejecutar en local, pero **no influyen** en la orientación ni en las recomendaciones mientras no exista un acuerdo contractual. Relacionado con `features/orientation.md`.

## 1. Propósito y límites

- Ofrecer experiencias breves y opcionales para que el estudiante **pruebe tipos de tarea** (razonar, organizar el espacio y decidir con recursos) y **reflexione** sobre lo que disfrutó.
- **No son tests:** no miden aptitudes, no dan puntajes vocacionales, no clasifican y no se presentan como validados. Está prohibido usar textos como «eres bueno para…», «tu perfil es…» o porcentajes de afinidad.
- **No cambian las recomendaciones:** el backend decide (ADR 0003) y el contrato no recibe resultados de retos. Así se indica en la interfaz.
- **Sin datos personales:** no hay texto libre ni almacenamiento persistente, y no se envía nada a la red.

## 2. Ubicación en la experiencia

- **Selector opcional** al terminar las preguntas, cuando llegan las recomendaciones (`status = ready`): una tarjeta «NEXI Challenges · Prueba un minireto (opcional)» **debajo** de las recomendaciones. Nunca bloquea ni retrasa verlas.
- Texto fijo del selector: «Es solo para explorar. No cambia tus opciones».
- También se accede desde la vista de desarrollo `#/dev/retos`, que existe solo en desarrollo.
- **Salir** en cualquier momento devuelve a las recomendaciones sin pérdida y sin confirmación.

## 3. Tres retos MVP

| Reto | Idea | Interacción accesible | Fin |
|---|---|---|---|
| **Lógica** · «Conecta la solución» (`logica_conecta`) | Unir piezas y caminos para que un sistema funcione, en 4 a 6 niveles cortos | Opciones como botones o radios, con descripción textual de cada patrón (no solo visual), y pistas opcionales | Completar o abandonar; sin límite de tiempo |
| **Diseño espacial** · «Diseña tu espacio» (`espacial_disena`) | Encajar de 3 a 5 piezas en una cuadrícula para llenar una forma (por ejemplo, un ambiente) | Arrastrar o, de forma equivalente, seleccionar la pieza y moverla con las flechas (R para rotar), con anuncios de posición en `aria-live`; casillas con coordenadas | Forma llena o «Terminar así» |
| **Emprendimiento** · «Tu primer emprendimiento» (`emprende_primer`) | De 3 a 4 decisiones con recursos limitados (qué vender, precio, cómo invertir un presupuesto ficticio) y consecuencias narradas | Tarjetas de decisión con opción única y teclado | Resumen narrativo de las decisiones, **sin «correcto» ni puntaje** |

- El contenido es ficticio y está marcado como ejemplo, sin cifras reales del mercado.
- Los textos y los patrones se revisan con el equipo antes de 04.6.

## 4. Reflexión posterior

Al terminar un reto, el estudiante responde preguntas de opción cerrada, sin texto libre:

- «¿Cuánto lo disfrutaste?» (escala de 5, con etiquetas).
- «¿Qué te gustó más?» (opción múltiple, por ejemplo: resolver, crear, decidir, planificar o nada en especial).
- «¿Te gustaría hacer algo así más seguido?» (sí, tal vez o no).

NEXI responde con una frase neutral que **devuelve la reflexión**, sin interpretarla: «Te gustó *decidir* en este reto. Puedes tenerlo en cuenta al revisar tus opciones». No sugiere carreras.

## 5. Resultados tipados internos

```ts
type RetoId = 'logica_conecta' | 'espacial_disena' | 'emprende_primer'
type ResultadoReto = {
  retoId: RetoId
  estado: 'completado' | 'abandonado'
  pasosRealizados: number           // interacción, no rendimiento
  reflexion: { disfrute: 1 | 2 | 3 | 4 | 5 | null; gustoMas: string[]; repetiria: 'si' | 'tal_vez' | 'no' | null }
}
```

- No hay aciertos, tiempos ni puntajes. Si la mecánica lo requiere para continuar (por ejemplo, en Secuencias), el acierto se usa solo **dentro** del reto y no forma parte del resultado.
- Los resultados viven en memoria durante la sesión y se descartan al salir o recargar.
- Los códigos de `gustoMas` se definen en una constante local; no son etiquetas del catálogo.

## 6. Arquitectura

```
features/juegos/
  tipos.ts          RetoId, RetoMeta, RetoProps { onPaso(), onFinish() }, ReflexionReto, ResultadoReto
  catalogo.ts       RETOS: metadatos, estado (pendiente | disponible), subfase y cargar() diferido
  flujo.ts          reducer: seleccion → inicio → jugando(pasos) → reflexion → resumen; devolucionNexi
  adaptador.ts      ChallengesAdapter y LocalChallengesAdapter (sin red)
  ChallengesHub.tsx contenedor del flujo (selector, detalle, juego diferido, reflexión y resumen)
  ui/               RetoCard, RetoArte (espacio para ilustración), ChallengeFrame («Salir del reto»), Reflexion
  dev/              DevRetosPage (#/dev/retos, solo desarrollo)
  retos/            04.6.2–04.6.4: un archivo por reto, cargado con React.lazy
```

- Un reto **pendiente** no tiene `cargar`. Su detalle se puede ver, pero «Empezar» queda deshabilitado con el motivo, y el reducer impide pasar a `jugando`: no se simula.
- `ChallengeFrame` ofrece siempre «Salir del reto», sin confirmación. El reto solo informa `onPaso` y `onFinish`.

- **Independientes:** cada reto no conoce la orientación, el gateway ni la API. La orientación solo monta `ChallengeSelector`.
- **Carga diferida:** cada reto va en su propio chunk (`React.lazy`) y no se descarga hasta elegirlo.
- **Componentes reutilizados:** HeroUI, `OptionCard`, `NexiAvatar` (`descubrimiento` y `celebración`), Motion y tokens existentes.

## 7. Adaptador de integración (pendiente de acuerdo)

```ts
interface ChallengesAdapter { registrar(resultado: ResultadoReto): Promise<void> }
```

- **Implementación actual:** `LocalChallengesAdapter`. `registrar` resuelve sin hacer nada: no usa red ni almacenamiento y descarta el resultado. `ChallengesHub` lo llama una vez por cada resultado nuevo (completado o abandonado).
- **Qué recibiría:** solo `ResultadoReto`, que incluye `retoId`, `estado`, `pasosRealizados` y `reflexion` (disfrute, `gustoMas` y si lo repetiría). No incluye aciertos, tiempos, puntajes, texto libre ni identificadores de sesión o persona.
- **Futura integración (PENDIENTE):** no hay endpoint, campo ni versión de contrato para los retos, y este documento no los define. Hasta que haya un acuerdo con backend registrado en `api-contract.md` y `/openapi.json`, se mantiene el adaptador local, la ruta solo de desarrollo y la exclusión de producción.
- **Propuesta para discutir con backend** (no implementar sin acuerdo): si se aprueba, el backend definiría si los resultados se envían, cómo se representan (por ejemplo, como códigos de gusto del vocabulario controlado declarados por el estudiante en la reflexión) y si afectan al flujo. Cualquier efecto en las recomendaciones lo decidiría el dominio del backend, con su evidencia.

## 8. Accesibilidad y movimiento

- Cada reto se completa con teclado y lector de pantalla, con una alternativa a todo arrastre.
- La información no depende solo del color o la forma (texto y patrones), el contraste es AA y los objetivos táctiles miden al menos 44 px.
- Sin límites de tiempo, sonidos ni destellos.
- Se puede saltar y salir siempre, y las instrucciones son breves con un ejemplo.
- Con movimiento reducido, sin animaciones de piezas ni celebraciones con movimiento; solo cambios de estado instantáneos.
- El tono es juvenil, no infantil.

## 8.1 «Conecta la solución» (04.6.2)

- **Lógica pura** (`retos/conecta/grafo.ts`):
  - Tablero con nodos tipados (`inicio`, `meta`, `normal` y `bloqueado`) y aristas generadas desde un mapa de texto, con aristas que se pueden quitar o añadir (diagonales).
  - `conectar` valida la conexión y la rechaza si es `no_adyacente`, `bloqueado`, `repetido` o `terminado`.
  - También incluye `deshacer`, `disponibles` y `esVictoria`, más `caminosSolucion` (búsqueda en profundidad) para verificar tableros y `vecinoEnDireccion` para el teclado.
- **Tableros:** tres, con contenido ficticio: «Primer circuito», «Rodeo» y «Atajos». Las pruebas verifican que cada uno es resoluble, tiene al menos dos caminos y contiene obstáculos.
- **Presentación** (`LogicaConecta.tsx`):
  - SVG adaptable con selección directa por ratón o táctil (zona de toque mayor que el nodo).
  - Teclado con foco itinerante: flechas para moverse, Enter o Espacio para conectar y Retroceso para deshacer.
  - Los tramos del camino son luminosos y se trazan con Motion; los nodos rechazados vibran.
  - Con movimiento reducido no se anima nada.
  - Las pistas no dependen solo del color: iconos de inicio, meta, check y X, anillo discontinuo en los nodos disponibles y una leyenda.
  - Cada nodo tiene una etiqueta accesible con su estado y un anuncio `aria-live`.
- **NEXI:** acompaña con frases neutrales, sin inferir aptitudes.
- **Controles:** deshacer, reiniciar, «Siguiente tablero», «Terminar aquí» tras cualquier victoria y «Terminar reto» al final. Sin cronómetro, puntaje, penalización ni ranking. `onPaso` cuenta las conexiones válidas, que forman `pasosRealizados` en el resultado.

## 8.2 «Diseña tu espacio» (04.6.3)

- **Lógica pura** (`retos/espacio/habitacion.ts`):
  - Habitación con cuadrícula, entrada (puerta en un muro y celdas interiores que deben quedar libres) y muebles con dimensiones.
  - Validación de una colocación: `fuera` (límites), `entrada` o `superpone`, informando con qué mueble choca.
  - `colocar` (también mueve), `rotar` 90° en su lugar, `retirar`, `completa` y `contarSoluciones` (búsqueda con retroceso).
- **Habitaciones:** dos, con contenido ficticio: «Tu cuarto» (6×5, cinco muebles) y «Sala de estudio compartida» (7×5, cinco muebles). Las pruebas verifican que cada una admite varias distribuciones válidas. Completar significa ubicar todos los muebles; no hay solución única ni «mejor».
- **Presentación** (`EspacialDisena.tsx` y `MuebleSvg.tsx`):
  - Muebles ilustrados en SVG original, previsualización con el mueble translúcido y un borde discontinuo con ✓ o ✗, y la entrada marcada con rayado, puerta e icono.
  - Tres formas equivalentes de jugar:
    - Arrastre con ratón o táctil de los muebles ya ubicados; se libera la captura implícita y no hay desplazamiento de página durante el arrastre.
    - Tocar un mueble de la lista y luego una celda.
    - Teclado sobre la habitación: flechas, R (girar), Enter (colocar), Suprimir (retirar) y Escape (cancelar).
  - Botones «Girar 90°», «Colocar aquí», «Retirar» y «Cancelar», y anuncios `aria-live` con el motivo de cada rechazo.
  - Motion para la aparición y el movimiento de los muebles; con movimiento reducido no hay animación.
- **Controles:** reiniciar, «Terminar así» (con al menos un mueble), «Siguiente habitación», «Terminar aquí» y «Terminar reto». `onPaso` cuenta colocaciones, movimientos y retiros. Sin tiempo ni puntaje.

## 8.3 «Tu primer emprendimiento» (04.6.4)

- **Lógica pura** (`retos/emprende/negocio.ts`), con dinero **ficticio** en soles enteros (sin decimales flotantes):
  - Productos con costo, precio y demanda conocida; presupuesto de S/ 100.
  - `leerCantidad` acepta solo enteros entre 0 y 99. `validarPedido` detecta valores no enteros, negativos, por encima del máximo, productos desconocidos y el exceso de presupuesto.
  - `inversion`, `disponible` y `maximoComprable`.
  - `simular` es determinista: vende el mínimo entre lo comprado y la demanda, y calcula ingresos, saldo final, diferencia, sobrantes y demanda no atendida.
  - `relato` describe hechos sin calificar.
- **Escenarios:** dos, ficticios: «Kiosco de la feria escolar» y «Puesto de manualidades». En ambos, comprar toda la demanda supera el presupuesto, así que hay que elegir. Las pruebas verifican que admiten estrategias válidas con resultados distintos; ninguna se marca como «mejor».
- **Presentación** (`EmprendePrimer.tsx` y `ProductoSvg.tsx`):
  - Tienda con toldo y productos ilustrados en SVG original, cada uno con costo, precio y demanda.
  - Botones − y + (el + se deshabilita al llegar al tope de presupuesto) y campo numérico con errores asociados.
  - Medidor de presupuesto animado y alerta de exceso.
  - Resultado con resumen (inversión, ingresos, saldo y diferencia), tabla accesible por producto (compraste, vendiste, sobró, faltó e ingresos) y barras de venta con Motion; con movimiento reducido no hay animación.
  - NEXI narra hechos sin juzgar.
- **Controles:** reiniciar pedido, «Abrir la tienda» (cada apertura cuenta como paso), «Probar otra estrategia» (conserva el pedido), «Siguiente escenario», «Terminar aquí», «Terminar así» y «Terminar reto». Sin dinero real, tiempo ni puntaje.

## 9. Subfases

| Subfase | Alcance | Estado |
|---|---|---|
| 04.6.1 | Arquitectura, catálogo tipado, selector, flujo, reflexión, resultados, adaptador local y `#/dev/retos` | **Hecha** |
| 04.6.2 | Reto «Conecta la solución» (`retos/conecta/`) | **Hecha** |
| 04.6.3 | Reto «Diseña tu espacio» (`retos/espacio/`) | **Hecha** |
| 04.6.4 | Reto «Tu primer emprendimiento» (`retos/emprende/`) | **Hecha** |
| 04.6.5 | Validación integral de los tres retos (siete escenarios, flujo compartido, resultados, limpieza, accesibilidad y exclusión de producción) y corrección de defectos de foco | **Hecha**: implementación local validada |
| 04.5.5 | Selector bajo resultados válidos (`RetosEnResultados`, ver `recommendations.md` §15), solo en desarrollo | **Hecho en desarrollo** |
| Pendiente | Ilustraciones originales de los retos, revisión de textos con el equipo y habilitación en producción e integración con backend, que requieren un acuerdo contractual | Pendiente |

## 10. Criterios de aceptación (04.6)

1. El selector aparece solo con `ready`, debajo de las recomendaciones, con el texto «No cambia tus opciones», y es opcional.
2. Los tres retos funcionan en local, cada uno en su chunk diferido, sin red ni almacenamiento persistente.
3. Cada reto se completa con teclado y tiene una alternativa al arrastre; axe no reporta violaciones estructurales en ambos temas.
4. Con movimiento reducido no hay animaciones de movimiento.
5. La reflexión es de opción cerrada y produce un `ResultadoReto` tipado, sin puntajes ni tiempos.
6. Ningún texto hace afirmaciones psicométricas ni sugiere carreras.
7. `LocalChallengesAdapter` no realiza llamadas de red; la integración queda bloqueada hasta el acuerdo contractual.
8. Hay pruebas focalizadas por reto, reflexión, selector y adaptador, además de lint, typecheck, build y `git diff --check`.

## Etapa `S3_reto` dentro de la orientación · 02/12/2026

- **Detección:** si la pregunta vigente es `S3_reto` con tipo `opcion_multiple`, `QuestionRenderer` muestra `RetosPregunta`, que reutiliza `ChallengesHub`, los tres retos y su reflexión cerrada. Solo aparecen los retos cuyo código ofrece el backend. Se pueden jugar uno o varios, y «Saltar» envía `codigos: []`.
- **Transparencia:** visible durante toda la etapa: «Estas experiencias nos ayudan a conocer qué actividades disfrutas. No son exámenes ni determinan tus capacidades».
- **Mapeo** (`src/features/juegos/s3Reto.ts`), solo con lo declarado:
  - El código del reto entra si el estudiante marcó en «¿Cuánto lo disfrutaste?» «Bastante» o «Mucho», o respondió «Sí» a «¿Te gustaría hacer algo así más seguido?».
  - «¿Qué te gustó más?» se traduce literal: resolver, crear, decidir y planificar. «Nada en especial» no se traduce.
  - Nunca se usa abandono, pasos, duración, éxito ni fracaso. Un reto con la reflexión omitida no aporta códigos.
  - Los códigos se deduplican, se filtran por las opciones del backend y se ordenan según esas opciones.
- **Envío:** el estudiante revisa «Lo que compartiremos» y puede desmarcar. Si hay más códigos que `max_selecciones`, no se trunca: se pide desmarcar. La respuesta es una sola y pasa por el controlador y el gateway existentes.
- **Bajo resultados:** si la etapa ya ocurrió, el selector pasa a «Vuelve a jugar», con el aviso de que lo compartido ya se envió y de que jugar no modifica las recomendaciones.
- **Mapa de autoconocimiento:** las elecciones de `S3_reto` aceptadas por el backend entran en «intereses» con la procedencia «De tus retos» y la etiqueta que envía el backend.
- **E2E real:** validado contra FastAPI `cc58df5` (ver `docs/frontend-progress.md`). Las elecciones aceptadas alimentan `perfil.etiquetas` y la afinidad del motor. El umbral de disfrute no se envía ni pondera.
- **Pantalla completa (QA-02):** la etapa y «Vuelve a jugar» abren `RetosInmersivos`, un diálogo HeroUI a pantalla completa que reutiliza `ChallengesHub`. Cerrarlo no envía ni avanza nada. La revisión y el envío siguen en la orientación.
- **Backend:** la pregunta está definida en `feat/agent-core` (`cc58df5`), con el mismo esquema y los mismos siete códigos. El ejemplo oficial está copiado sin editar en `frontend/contracts/cc58df5/examples/turno-reto.json`. El OpenAPI no cambia.
