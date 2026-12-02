# Especificación · Perfil vocacional (fase 05)

> **Estado:** 05.1 aprobada, 05.2 aprobada (12/12) y 05.3 completada y validada manualmente (16/16; 30/11/2026, §15). 05.4 cerrada técnicamente y validada manualmente (§16; **7/7 sin observaciones**, confirmación del 01/12/2026). 05.5 pendiente. Los datos reales dependen de 04.4. La FODA se sustituye por **«Mi mapa de autoconocimiento»** (§7). Recharts 3.10.1 y react-is 19.3.1 incorporados en 05.3. **Fuentes:** `api-contract.md` (v0.2), `logica-orientacion.md` (§3–4), `backend/data/manantial-perfiles.csv`, los modelos de vista de `features/orientation`, `recommendations.md`, `challenges.md` y el ADR 0006. Este documento no modifica el contrato.

## 1. Objetivo y principios

Mostrar al estudiante **lo que compartió** y **cómo se relaciona con las alternativas recibidas**, con datos trazables, para que pueda revisarlo y conversarlo en familia.

- **Orienta, no decide.** El perfil describe lo que el estudiante declaró; no lo califica.
- **Prohibido:** puntajes, porcentajes de aptitud, rankings de capacidades, radares de habilidades, indicadores psicométricos o diagnósticos.
- **Los resultados de NEXI Challenges no se usan** para inferir capacidades ni intereses. Además, son locales y están excluidos de producción (`challenges.md` §7).
- **Sin datos inventados:** cada dato viene de un campo del contrato o de una respuesta del propio estudiante en la sesión. Si falta, se dice.
- **Zero-PII:** solo vive en memoria, sin persistencia ni exportación. No se muestran `edad`, `grado` ni `ciudad` (minimización), aunque lleguen.
- **Evidencia:** no se presenta como validado («a validar con un piloto»).

## 2. Auditoría de fuentes

| Fuente | Qué aporta | Estado en el frontend |
|---|---|---|
| `updated_profile` (`Perfil`) en cada turno | `edad`, `grado`, `intereses[]`, `fortalezas[]`, `notas{curso: AD/A/B/C}`, `presupuesto_mensual_soles`, `preferencia` (≤120), `preocupacion` (≤120) | Aún **no se mapea desde HTTP**: `TurnoVista.perfil` es opcional desde 05.2. El adaptador de 04.4 sigue pendiente; backend disponible según actualización del 01/12/2026 |
| `profile_completeness` (0–100) y `estado` (S0–S8) | Información reunida y etapa | Ya mapeados (`completitud` y `etapa`) |
| `recommendations[]` | `afinidades_detectadas`, `por_que_encaja_estudiante`, `estado_economico`, `viabilidad_economica`, pensiones, duración y `origen_dato` | Mapeados en `RecomendacionVista` (04.5) |
| `agent_message` | Mensaje de NEXI, que puede venir reformulado por la IA | Mapeado (`mensajeNexi`) |
| Respuestas de la sesión (S3_ambicion, S3_preocupacion, S4_* dilemas) | Elecciones literales del estudiante, con su etiqueta | Retenidas desde 05.2 como declaraciones aceptadas en memoria; 05.4 conserva el contexto original de la pregunta |
| Pesos G/C/V, capacidad C, puntaje y ruta | Cálculos internos del backend (`logica-orientacion.md` §3.4–3.7) | **No se exponen** en el contrato |
| `manantial-perfiles.csv` (P01–P10) y `GET /profiles` | Perfiles **ficticios oficiales** | Aptos como fixtures de desarrollo, marcados como fixture |
| NEXI Challenges (`ResultadoReto`) | Interacción y reflexión local | **Excluidos** del perfil |

## 3. Clasificación de campos

**D:** disponible en el contrato. **DJ:** derivado justificable (solo reorganiza o compara datos existentes, sin interpretar). **A:** ausente.

| Elemento | Clase | Fuente | Uso permitido |
|---|---|---|---|
| Intereses declarados | D | `Perfil.intereses` | Chips con el texto literal |
| Fortalezas declaradas | D | `Perfil.fortalezas` | Chips con el texto literal («Lo que dices que se te da bien») |
| Notas por curso | D | `Perfil.notas` (autodeclaradas) | Lista o gráfico ordinal AD > A > B > C; «No sé» como texto; sin promedios ni conversión numérica visible |
| Presupuesto mensual | D | `Perfil.presupuesto_mensual_soles` | Mostrarlo como «límite inferior del rango que elegiste». El valor 0 es ambiguo («menos de S/ 700», «solo pública» o «No sé»), así que se muestra «S/ 0 (límite inferior)» con una nota para confirmar en familia |
| Preferencia y preocupación | D (si llegan) | `Perfil.preferencia` y `Perfil.preocupacion` | Texto literal, sin reinterpretar |
| Información reunida | D | `profile_completeness` | Barra de progreso existente; **no** es una medida de aptitud |
| Edad, grado y ciudad | D | `Perfil` y CSV | **No se muestran** (minimización) |
| Ambición y preocupaciones elegidas | DJ | Respuestas S3 retenidas en memoria | «Elegiste: …» con la etiqueta del banco |
| Prioridades declaradas | DJ | Respuestas S4 (dilemas) en memoria | Lista de las elecciones («Algo que me encanta, aunque me cueste»). **Sin pesos ni porcentajes** |
| Pesos G/C/V y orden de prioridades numérico | **A** | Internos del backend | No mostrar ni recalcular |
| Restricciones económicas por alternativa | D | `estado_economico`, `viabilidad_economica`, pensiones con `origen_dato` | Mostrar lo recibido; **no** recalcular la regla de §3.3 en el cliente |
| Presupuesto frente a pensión referencial | DJ | `presupuesto` y pensión mín./máx. de cada recomendación | Comparación visual de dos datos existentes, rotulada como referencial |
| Afinidades por alternativa | D | `afinidades_detectadas` | Literal, por carrera |
| Resumen personalizado (redactado) | **A** | No hay campo de resumen de perfil | No generar texto interpretativo. Se permite un **resumen declarativo** con plantilla («Compartiste estos intereses: …») y el `agent_message` recibido |
| Capacidad, puntaje y aptitud | **A** y **prohibido** | — | Nunca |
| FODA | **A** | El contrato no define debilidades, oportunidades ni amenazas | Construirla exige interpretar: queda **bloqueada** (§7) |
| Resultados de Challenges | Excluidos | — | No se usan |

## 4. Visualizaciones (Recharts)

**Aptas** (datos trazables y sin escalas inventadas):
1. **V1 · Notas que declaraste.** Barras horizontales por curso sobre una escala **ordinal y categórica** (C, B, A, AD), con etiquetas textuales en el eje y sin valores numéricos. «No sé» aparece fuera del gráfico, en texto. Sin promedio.
2. **V2 · Presupuesto frente a pensión referencial.** Por cada alternativa válida, una barra de rango (mínimo a máximo) y una línea de referencia en el presupuesto declarado. Muestra `origen_dato`. Una carrera con rango ausente o inconsistente no se dibuja y se indica «Dato no disponible».
3. **V3 · Duración de las alternativas** (opcional): años por alternativa, junto a la ambición elegida si existe.

**No aptas:** radar de habilidades, porcentajes de interés, distribución de pesos, «compatibilidad %» y cualquier índice compuesto.

**Requisitos de todo gráfico:**
- `figure` con título y descripción, y **tabla equivalente** visible mediante un conmutador.
- Colores con tokens y estados que no dependen solo del color.
- `isAnimationActive={false}` cuando hay movimiento reducido.
- Contenedor con alto reservado, funcional a 320 px, y carga diferida.

## 5. Recharts: compatibilidad (evaluada el 30/11/2026, sin instalar)

- **Aprobado** en el ADR 0006 («perfil con datos disponibles y trazables»), con instalación diferida a la fase 05.
- **npm:** la última versión es 3.11.3 (29/11/2026). Los peers son `react`, `react-dom` y `react-is` (^16.8–^19) y `@types/react`, así que es **compatible con React 19.3.1**.
- **`react-is` es un peer obligatorio** y no está instalado como dependencia directa (solo hay `react-is@17` transitivo por las pruebas). Habrá que añadir `react-is@19.3.1`, alineado con React.
- **Dependencias transitivas** (redux toolkit, immer, reselect, victory-vendor): el peso es relevante. Se medirá al instalar, y los gráficos irán en un chunk diferido fuera de `index`.
- **Versión recomendada:** 3.10.1 (25/07/2026), o 3.11.x cuando cumpla al menos dos semanas (3.11.0 es del 17/11). Se fija la versión exacta y se instala **en 05.3, previa autorización**.
- **Accesibilidad:** Recharts 3 incluye `accessibilityLayer` (teclado y ARIA básicos). No sustituye a la tabla equivalente.

## 6. Arquitectura propuesta

```
features/perfil/
  model/perfilVista.ts      PerfilVista (interno; no es un DTO)
  model/derivados.ts        funciones puras: resumen declarativo, prioridades declaradas, comparación de presupuesto
  ui/PerfilPanel.tsx        composición y estados
  ui/DeclaradoChips.tsx     intereses y fortalezas
  ui/ResumenDeclarado.tsx   plantilla sin interpretación + agent_message recibido
  ui/RestriccionesPanel.tsx estado económico y viabilidad por alternativa (reutiliza textos de 04.5)
  ui/ChartFrame.tsx         figure, título, descripción, conmutador de tabla y fallback
  ui/charts/NotasChart.tsx, PresupuestoChart.tsx   (Recharts, diferidos, 05.3)
  fixtures/perfiles.fixture.ts   P01–P10 del CSV oficial, marcados FIXTURE, solo en desarrollo
  dev/DevPerfilPage.tsx     #/dev/perfil (solo desarrollo)
```

- **Modelos de vista** (internos):
  - `PerfilVista = { intereses: string[]; fortalezas: string[]; notas: Partial<Record<CursoCodigo, Nota>>; presupuestoLimiteInferior: number | null; preferencia: string | null; preocupacion: string | null }`. No incluye `edad`, `grado` ni `ciudad`.
  - `DeclaracionesSesion = { ambicion?: OpcionElegida; preocupaciones?: OpcionElegida[]; dilemas: OpcionElegida[] }`.
  - `TurnoVista.perfil: PerfilVista | null`, que el adaptador de 04.4 llenará desde `updated_profile`.
- **Retención de respuestas (05.2):** el controlador conserva en memoria las `RespuestaVista` aceptadas, con su etiqueta, para las preguntas S3 y S4. Se descartan con `limpiar` y `reiniciar`, y nunca se persisten.
- **Reutilización:** `RecomendacionVista`, `integridadResultados`, `CarreraImagen` (miniaturas), `StageProgress`, `NexiAvatar`, HeroUI (`Tabs`, `Card`, `Chip`), Motion y tokens.

## 7. FODA (bloqueada)

El contrato no define campos FODA. Derivar debilidades, oportunidades o amenazas exigiría **interpretar** y rozaría el diagnóstico, lo que el plan prohíbe («FODA con soporte confirmado»).

- **Decisión (05.2):** la FODA se **sustituye por «Mi mapa de autoconocimiento»**, con cuatro cuadrantes (fortalezas, intereses, prioridades y preocupaciones), solo información declarada y trazable y sin inferencias psicológicas. La opción (b) queda adoptada; la (a) sigue disponible si el backend entrega cuadrantes con su origen.
- **Opciones para 05.4:**
  - (a) El backend define y entrega los cuatro cuadrantes con su origen.
  - (b) Se acuerda un panel **declarativo** sin la etiqueta FODA: «Lo que te impulsa» (intereses y fortalezas) y «Lo que te preocupa» (preocupación y preocupaciones elegidas), con texto literal.
- La opción declarativa (b) quedó adoptada en 05.2 y cerrada localmente en 05.4; cualquier FODA entregada por backend requerirá un acuerdo adicional.

## 8. Navegación

- En `OrientationPage`, cuando hay resultados válidos y no hay aviso, se muestran pestañas en la misma página: **«Tus opciones» | «Tu perfil»**. No hay una ruta nueva porque la sesión vive en memoria y un cambio de hash desmontaría la vista.
- Cambiar de pestaña conserva las recomendaciones, la pregunta pendiente, el historial y los retos abiertos. El foco va al encabezado del panel.
- Con un aviso de riesgo no se muestran pestañas, porque el aviso tiene prioridad.
- Durante las preguntas, «Tu perfil hasta ahora» es opcional y se decide en 05.5, con la etiqueta «en construcción».
- `#/dev/perfil` existe solo en desarrollo, con los fixtures P01–P10 y casos incompletos.

## 9. Estados incompletos

| Caso | Comportamiento |
|---|---|
| `perfil` nulo (sin adaptador o sin datos) | «Todavía no tenemos información para tu perfil», sin gráficos |
| Lista vacía (intereses o fortalezas) | «Aún no lo compartiste» |
| Notas parciales | Solo se dibujan las conocidas; «No sé» y las faltantes se listan en texto |
| Presupuesto nulo | «Dato no disponible»; V2 no se dibuja |
| Presupuesto 0 | Nota de ambigüedad (§3) |
| Alternativas no válidas | V2 y las restricciones no se muestran (se reutiliza `integridadResultados`) |
| Completitud baja | Se muestra la información reunida con la etiqueta «Perfil en construcción»; no se oculta nada ni se infiere |
| Recharts no carga (chunk fallido) | `ChartFrame` muestra la tabla equivalente |

## 10. Accesibilidad y responsive

- Un `h2` por pestaña, con el foco al cambiar. Las pestañas de HeroUI funcionan con flechas.
- Gráficos en `figure` con una descripción textual del contenido (por ejemplo, «Matemática: AD; Comunicación: A…») y una tabla equivalente.
- Contraste AA con los tokens; no depender solo del color (patrones o etiquetas).
- Objetivos táctiles de al menos 44 px, funcional a 320 px y con zoom al 200 %.
- Con movimiento reducido no hay animación de Recharts ni de Motion.
- Ambos temas mediante tokens; colores de series con variables CSS.

## 11. Subfases

| Subfase | Alcance | Depende de |
|---|---|---|
| 05.1 | Esta especificación | — |
| 05.2 | `PerfilVista`, derivaciones puras, retención de respuestas en memoria, fixtures P01–P10, `PerfilPanel` sin gráficos (chips, resumen declarativo y restricciones) y `#/dev/perfil` | — (fixtures oficiales) |
| 05.3 | Instalar Recharts y `react-is` (con autorización), `ChartFrame`, V1 y V2 diferidos con tablas equivalentes y medición del bundle | Autorizar la dependencia |
| 05.4 | «Mi mapa de autoconocimiento» (sustituye a la FODA): contexto de las elecciones, origen real por cuadrante y fixture de laboratorio (§16) | Cierre técnico/manual 7/7; datos reales con 04.4 |
| 05.5 | Pestañas en la orientación, validación integral y cierre local | 04.4 para datos reales |

## 14. Implementación 05.2 · 30/11/2026

- **`features/perfil`:**
  - `model/perfil.ts`: `PerfilVista` sin edad, grado, ciudad, preferencia ni preocupación, `DeclaracionVista`, cursos y la escala de letras C → AD.
  - `model/mapa.ts`, puro: `PREGUNTAS_DECLARABLES` (S3_ambicion y S4_* como prioridades, S3_preocupacion como preocupaciones), `declaracionDe` y `registrarDeclaracion`, `construirMapa`, `estadoPerfil` y `resumenDeclarativo` por plantilla.
  - `ui/PerfilPanel` (diferido), `MapaAutoconocimiento` y `NotasDeclaradas` (letras con una escala visual, sin números).
  - `fixtures/perfiles.fixture.ts` (P01–P10 generados desde el CSV oficial) y `dev/DevPerfilPage` (`#/dev/perfil`, solo en desarrollo).
- **Controlador:** `EstadoOrientacion.declaraciones` se llena solo en `EXITO`, es decir, cuando el backend acepta la respuesta. Solo guarda códigos de opciones cerradas convertidos a su etiqueta: nunca texto libre ni respuestas omitidas. Una nueva respuesta a la misma pregunta reemplaza a la anterior, se borra al reiniciar o salir y no se persiste.
- **`TurnoVista.perfil`:** queda opcional, para que lo llene el adaptador de 04.4. Hoy, en la orientación real, es `null` y se muestra el estado ausente.
- **Pestañas** (`orientation/ui/PestanasResultados`):
  - ARIA tablist, tab y tabpanel con foco itinerante (flechas, Inicio y Fin). El foco se queda en la pestaña, según el patrón ARIA (§10 se ajusta a esta práctica).
  - Los paneles inactivos se **ocultan sin desmontarse**, y la pregunta pendiente también se oculta con «Tu perfil». Así se conservan las recomendaciones, los retos, el historial y la selección del feedback.
  - El perfil se descarga la primera vez que se abre.
  - Solo aparecen con resultados válidos y sin aviso.
- **Pestañas propias en lugar de `Tabs` de HeroUI:** así se garantiza que los paneles inactivos no se desmonten. Estilo con los tokens existentes e indicador animado con Motion, que respeta el movimiento reducido.
- **Datos:** solo P01–P10 en los campos compatibles. Sin sesión, las prioridades y preocupaciones aparecen vacías en el laboratorio; no se inventaron declaraciones. El caso parcial se construye **quitando** campos de P03.

## 15. Visualizaciones 05.3 · 30/11/2026

- **Dependencias:** `recharts@3.10.1` y `react-is@19.3.1`, con versión exacta. Se instalaron sin conflictos y `npm ls --all` sale limpio.
- **`model/graficos.ts`** (puro): `notasParaGrafico` (solo letras y lista de no compartidas) y `rangosPension`, que solo admite rangos válidos (números finitos ≥ 0 con mínimo ≤ máximo) y registra los ausentes o inconsistentes como no disponibles, conservando `fuente`. El presupuesto (`presupuesto_mensual_soles`) y las pensiones (`pension_*_soles`) son importes **mensuales en soles**, así que son comparables.
- **`ui/ChartFrame.tsx`:** `figure` con título y descripción (con un resumen textual para lectores de pantalla) y el conmutador «Ver tabla» / «Ver gráfico».
  - Un límite de errores muestra la **tabla equivalente** si el chunk del gráfico falla.
  - El gráfico es `aria-hidden`; la información accesible está en la descripción y en la tabla.
- **V1** (`charts/NotasChart`): puntos sobre una escala ordinal C, B, A y AD, sin barras ni promedios.
  - **Limitación técnica:** en Recharts 3.10.1 un eje de categorías no respeta un orden fijo ni las categorías ausentes (comprobado en jsdom). Por eso, **dentro del componente** la posición de cada letra es su índice en `LETRAS`, que solo sirve para dibujar.
  - Ese índice no se muestra, no se calcula con él y no existe en el modelo de dominio ni en las tablas. Los ticks, el tooltip y la descripción muestran letras.
- **V2** (`charts/PresupuestoChart`): barras de rango mínimo–máximo por alternativa válida y una línea de referencia «Tu presupuesto».
  - Muestra el origen y lista los «Dato no disponible».
  - El texto aclara que «no indica si puedes pagarla», y no se usan estados ni etiquetas de asequibilidad.
  - Solo aparece con perfil, presupuesto y alternativas válidas, que solo existen dentro de las pestañas.
- **Diseño:** colores con variables CSS (ambos temas) y `isAnimationActive={!reducedMotion}`. Alto reservado según el número de filas; tabla con desplazamiento horizontal en móvil.
- **Laboratorio** `#/dev/perfil`: el caso predeterminado es «P01 + C27», la única pareja autorizada; el resto de P02–P10 muestra solo V1.
- **Carga diferida:** Recharts queda en chunks diferidos del perfil, fuera del bundle inicial (`index`) y de la landing.
- **Pruebas:** en jsdom, `ResponsiveContainer` mide 0. Las pruebas de renderizado sustituyen **solo en el test** ese contenedor por uno de tamaño fijo, sin cambiar el componente.

## 16. Mapa de autoconocimiento 05.4 · 30/11/2026

- **`DeclaracionVista`** guarda `preguntaId` (identificador estable para evitar duplicados y reemplazar respuestas) y `pregunta`, el **texto original** recibido en el turno. Solo se guarda una respuesta aceptada de una pregunta cerrada declarable; nunca texto libre.
- **`ItemMapa`** tiene una `clave` estable (pregunta y etiqueta) y un `contexto` opcional, la pregunta, solo en las elecciones de la sesión.
- **`MapaAutoconocimiento`:**
  - La elección del estudiante va en primer plano (negrita) y la pregunta como contexto secundario (texto pequeño y atenuado, con «Respuesta a la pregunta:» para lectores de pantalla).
  - El **origen se deriva de los elementos de cada cuadrante** («De tu perfil» o «De tus respuestas»): un cuadrante vacío no muestra origen. Se eliminó el pie genérico de 05.2.
- **Fixture de desarrollo** (`fixtures/declaraciones.fixture.ts`): S3_ambicion, S4_gusto_vs_facilidad, S4_gusto_vs_viabilidad («Me da igual», para mostrar el valor del contexto) y S3_preocupacion. Las preguntas y etiquetas son literales del banco oficial, y se construyen con la regla productiva (`declaracionDe` y `registrarDeclaracion`).
  - Solo se usa en `#/dev/perfil`, caso «P01 + C27 + elecciones de ejemplo del banco oficial».
  - No modifica P01–P10, no es un respaldo productivo y no añade rutas.
- **Integración real:** el perfil y las preocupaciones de `updated_profile` siguen condicionados a 04.4 y a la confirmación de que son opciones cerradas. No se escribieron tipos del backend a mano.

### Cierre técnico y validación manual de 05.4 · 01/12/2026
05.4 queda completada técnicamente y validada manualmente: el usuario confirma **7/7 aprobadas, sin observaciones**:
1. Prioridades con tres elecciones y sus preguntas.
2. «Me da igual» contextualizado con «¿Y entre estas dos?».
3. Preocupaciones correctamente representadas.
4. Origen correcto de cada cuadrante.
5. Estados vacíos sin etiquetas de origen incorrectas.
6. Temas claro, oscuro y móvil aprobados.
7. Lector de pantalla anuncia el contexto de las respuestas.

La conformidad manual es independiente de las **243/243 pruebas** de la última suite, ejecutada en tres lotes consecutivos (60 + 101 + 82), y de lint, typecheck y build registrados en 05.4. En esta intervención documental no se repitieron suites ni validaciones visuales. El cierre es local: los datos reales siguen condicionados a **04.4**; **05.5 no se implementó ni se cerró**. Se mantiene para 05.5 la observación previa sobre el foco de llegada con resultados y feedback.

## 12. Criterios de aceptación

1. Solo se muestran campos D o DJ de §3. No hay puntajes, porcentajes de aptitud, pesos, índices compuestos ni datos de Challenges.
2. No se muestran `edad`, `grado` ni `ciudad`. No hay persistencia, exportación ni red adicional.
3. El presupuesto se rotula como límite inferior, con la nota para S/ 0.
4. Las notas usan una escala ordinal textual, con «No sé» fuera del gráfico y sin promedio.
5. V2 usa solo pensiones recibidas con su `origen_dato` y omite los rangos ausentes o inconsistentes.
6. El resumen es declarativo (plantilla y mensaje recibido), sin interpretación generada en el cliente.
7. La FODA no se implementa sin la decisión de §7.
8. Cada gráfico tiene título, descripción y tabla equivalente, carga diferida y respeta el movimiento reducido. Si falla la carga, se muestra la tabla.
9. Las pestañas conservan el estado de la orientación. El aviso tiene prioridad.
10. Todos los estados de §9 están cubiertos.
11. Teclado, axe sin violaciones estructurales en ambos temas, contraste AA y diseño funcional a 320 px y con zoom al 200 %.
12. Los fixtures P01–P10 están marcados y solo existen en desarrollo; producción no los incluye.
13. Pruebas focalizadas por subfase; lint, typecheck, build, contraste, `--maxWorkers=1` y `git diff --check`. La revisión manual se registra aparte.

## 13. Bloqueos

- **04.4:** backend y OpenAPI disponibles según actualización del usuario; queda revisar/exportar el contrato, generar tipos y conectar/validar `updated_profile` mediante el adaptador. La integración frontend no está completada.
- Según la confirmación del usuario del 01/12/2026, `origin/feat/agent-core` en `d301f24` está ejecutándose en un worktree independiente en `http://127.0.0.1:8000`, con proveedor de reglas y sesiones en memoria. Python 3.12.10; 199/199 pruebas, Ruff y pip check aprobados; Swagger, OpenAPI y `GET /api/v1/profiles` responden HTTP 200. Es validación independiente del backend, no prueba de integración frontend. No se reconsultó el servicio ni se modificó su worktree en este cierre. Gemini, OpenRouter y Supabase no se declaran verificados.
- **FODA:** sustituida por el mapa declarativo aprobado (§7); no se añaden inferencias ni cuadrantes no contratados.
- **Recharts y `react-is`:** incorporación resuelta en 05.3; no bloquea el checkpoint.
- **Coordinar con backend:** confirmar si `Perfil.preferencia` y `Perfil.preocupacion` derivan de códigos o de texto libre (Zero-PII) y si `updated_profile` llega completo en cada turno.
