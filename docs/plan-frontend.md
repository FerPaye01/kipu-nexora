# Plan frontend · NEXORA-AI

## Alcance y método
Aplicar SDD: especificar, planificar, implementar, verificar y documentar. Contexto en [spec-master](spec-master.md); estado real en [frontend-progress](frontend-progress.md). Este plan no acredita implementación.

## Integración incremental 04.4 · actualización 02/12/2026

| Bloque | Alcance | Estado |
|---|---|---|
| 04.4.1 | Diagnóstico contractual y HTTP S0–S8 | Completado; backend `d301f24`, proveedor reglas y sesiones en memoria |
| 04.4.2 | Generación reproducible de tipos OpenAPI | Implementada; copia provisional fijada a `d301f24`, generador 7.4.4 |
| 04.4.3 | Adaptadores puros de transporte | Implementados y aislados del recorrido activo |
| 04.4.4 | Cliente HTTP | Implementado: Fetch nativo, validación runtime, errores tipados, timeout y cancelación; sin consumo desde la UI |
| 04.4.5 | Gateway vocacional real | **Completada** (validación manual 8/8): `httpGateway.ts` y laboratorio `#/dev/orientacion-real` solo en desarrollo. El recorrido público sigue deshabilitado |
| 04.4.6 | Recuperación y reanudación | Subdividida: **04.4.6.1** reanudación con código de retorno y **04.4.6.2** restauración del estado, implementadas y pendientes de validación manual. **04.4.6.3** recuperación ante 409 y envíos inciertos y **04.4.6.4** idempotencia (incluida la de `resume`, hoy solo observada), historial y texto adicional siguen pendientes de coordinación contractual. Antes de activar públicamente la reanudación familiar hay que preservar el progreso familiar desde el backend (04.4.7) |
| 04.4.7 | Perfil y familia con datos reales | MVP implementado: perfil real, pestaña «Para tu familia», transición a los dilemas familiares y cierre. Pendiente de validación manual |
| 04.4.7 | Integración de perfil y familia | Pendiente; no reconstruir historial ausente |
| 04.4.8 | Validación integral y activación | Pendiente; sin activación de producción anticipada |

Procedimiento, proyección de `patternProperties`, ubicación provisional y reconciliación: [contrato frontend](../frontend/contracts/README.md). Los tipos se generan en `src/shared/api/tipos.ts`; no se editan manualmente. La integración 04.4 continúa abierta y los datos reales del perfil siguen condicionados a su cierre. El diagnóstico confirmó OpenAPI servido/versionado coincidente, CORS, sesión, recomendaciones, feedback y retorno; no equivale a integrar la UI.

Dependencias con backend: 409 solo entrega el identificador de pregunta pendiente (no el objeto recuperable); no existe garantía de idempotencia; acordar recuperación/reanudación y semántica de texto adicional. `requiere_carrera` proviene de OpenAPI, aunque la documentación narrativa frontend necesita reconciliación posterior. No modificar unilateralmente el contrato ni habilitar proveedores externos.

## Stack aprobado
| Tecnología | Uso |
|---|---|
| React | Interfaz por componentes |
| TypeScript | Tipado estricto |
| Vite | Desarrollo y build |
| Tailwind CSS | Estilos y tokens |
| HeroUI | Componentes principales |
| React Bits y Motion | Interacciones diferenciadoras |
| Lucide React | Iconografía |
| Recharts | Visualización del perfil vocacional |

Versiones concretadas en fase 00.3; consultar la tabla y requisitos en [README frontend](../frontend/README.md). React Bits se incorporará selectivamente; Recharts se difiere hasta fase 05. Véase [ADR 0006](adr/0006-stack-frontend.md).

## Arquitectura por features
Conservar `frontend/src/features/`: `chat-nexi`, `swipe`, `juegos`, `foda`, `carreras`, `becas` y `familia`. `src/shared/` reúne UI común, hooks y cliente API; tipos generados en `src/shared/api/tipos.ts`, conforme al plan backend.

Añadir composición de aplicación, landing, onboarding y perfil al implementar su fase, sin crear abstracciones anticipadas. Componentes específicos dentro de su feature; compartir elementos reutilizados. Coordinar componentes y sistema visual con UI/UX.

- Mobile first, español, teclado, foco visible, etiquetas accesibles y movimiento reducido.
- Backend-driven UI: renderizar `pregunta.tipo` y `pregunta.opciones`; el backend determina secuencia y recomendaciones.
- Generar tipos desde OpenAPI. Pydantic y `/openapi.json` prevalecen sobre ejemplos documentales.
- Base API `/api/v1`; coordinar URL y CORS con backend. Secretos solo en backend; `VITE_*` es público.
- Zero-PII, procedencia de datos y mínimo tres caminos comparables. No inventar valores para gráficos o comparaciones.

## Roadmap y criterios de cierre
| Fase | Alcance | Evidencia de cierre prevista |
|---|---|---|
| 00 | Inicialización, documentación, dependencias y arquitectura | Documentación acordada; después, versiones comprobadas y esqueleto con build y tipado correctos |
| 01 | Design System, tokens, componentes y accesibilidad | Componentes revisados en móvil y con teclado |
| 02 | Landing Page | Contenido estratégico y navegación revisados |
| 03 | Onboarding y sesión anónima | Entrada y estados de sesión sin PII verificados |
| 04 | Experiencia vocacional, NEXI, preguntas dinámicas, swipe y actividades | Renderizado y respuestas de tipos contractuales verificados |
| 05 | Perfil vocacional, gráficos y FODA | Visualización trazable; FODA con soporte confirmado |
| 06 | Recomendaciones y comparador | Tres o más opciones con datos y explicaciones comparables |
| 07 | Modo Familia | Comparación familiar sobre la misma sesión |
| 08 | Integración FastAPI, OpenAPI, sesiones y perfiles demo | Tipos generados y recorrido integrado demo verificado |
| 09 | QA y despliegue | Validación global, accesibilidad y demo desplegada verificadas |

Fase 04 detallada en `docs/features/orientation.md`, con las subfases 04.1–04.7. Se puede avanzar sin backend en 04.2 (diseño, renderizadores y fixtures), 04.3 (reducer y gateway) y 04.6 (miniretos en local). En cambio, 04.4 y 04.7 dependen de OpenAPI y del backend.

NEXI Challenges (`docs/features/challenges.md`) es una **propuesta**: tres miniretos opcionales y locales en `features/juegos`, sin efecto en las recomendaciones ni integración hasta que haya un acuerdo contractual.

FODA, juegos y becas sujetos a datos y soporte confirmado del backend. Su carpeta o fase no acredita disponibilidad. Aunque la integración completa se cierre en 08, acordar el contrato y obtener OpenAPI antes de implementar funcionalidades dependientes.

## Verificación y pendientes
Ejecutar pruebas focalizadas por bloque y validación global al cerrar fases. Registrar comandos, resultados reales y limitaciones en el progreso. En documentación: alcance, enlaces locales, `git diff --check` y `git status -sb`. En código futuro: tipado, build y pruebas de comportamiento según lo implementado.

Contrato v0.2 revisado en 04.4.1 y tipos generados en 04.4.2 desde OpenAPI de `d301f24`. Swipe y metadata de feedback se adaptan sin alterar el contrato; quedan los acuerdos de recuperación, reanudación, idempotencia y texto adicional. No alterar arquitectura o contrato unilateralmente ni hacer commit, push o merge sin autorización.

Fundamentos visuales de fase 01: [Design System](design-system.md), tokens y catálogo temporal implementados en bloque 01.2; revisión manual pendiente.

## Resultados vocacionales · 04.5
Hoja de ruta de 04.5: 04.5.1 (especificación), 04.5.2 (tarjeta), 04.5.3 (avisos y estados especiales), **04.5.4 (recursos visuales de carreras**, catálogo en [carrera-assets.md](features/carrera-assets.md)) y **04.5.5 (incorporación de NEXI Challenges)**. **04.5 cerrada localmente el 30/11/2026**, con 40/40 comprobaciones manuales y 203/203 pruebas. Quedan 34 ilustraciones delegadas y no bloqueantes. 04.4, la integración real (incluidos la nota familiar y el código de retorno con datos reales) y el cierre 04.7 dependen del backend. 05.1–05.4 completadas localmente; 05.5 pendiente.

## Perfil vocacional · 05
Especificación en [vocational-profile.md](features/vocational-profile.md) (05.1, 30/11/2026). Subfases:
- **05.1:** especificación.
- **05.2 (hecha):** modelos, derivaciones puras, retención de respuestas en memoria, fixtures P01–P10, panel sin gráficos y pestañas en la orientación.
- **05.3 (completada y validada manualmente, 16/16):** `recharts@3.10.1` y `react-is@19.3.1`, gráficos V1 (notas ordinales) y V2 (presupuesto frente a pensión) con tablas equivalentes, en chunks diferidos.
- **05.4 (cierre técnico y manual confirmado el 01/12/2026, 7/7 sin observaciones):** «Mi mapa de autoconocimiento», que sustituye a la FODA. Muestra la pregunta original como contexto de cada elección, el origen real por cuadrante y tiene un fixture de laboratorio del banco oficial. Los datos reales dependen de 04.4.
- **05.5 (pendiente de autorización):** validación integral de las pestañas existentes, unificación del foco de llegada con feedback y cierre local. No implementada en esta intervención.

Cierre 05.4: 243/243 pruebas de la última suite, en tres lotes consecutivos, y 7/7 comprobaciones manuales confirmadas por el usuario. Evidencia previa, no reejecutada en este cierre documental. El checkpoint 05.1–05.4 sigue local y sin commit sobre 8f80107.

Sin puntajes, porcentajes de aptitud ni datos de Challenges. Los datos reales dependen de 04.4.

Especificación [recommendations.md](features/recommendations.md), bloque documental 04.5.1: tarjetas básicas con los campos de v0.2, ausencias explícitas, seguridad, modelos de vista, fixtures trazables y selector opcional de Challenges condicionado al acuerdo existente. El comparador detallado sigue en fase 06.

04.4 continúa abierta: el hallazgo histórico de solo health en 1617a51 no describe el backend actualizado. Según la confirmación del usuario del 01/12/2026, `origin/feat/agent-core` en `d301f24` está ejecutándose en un worktree independiente en `http://127.0.0.1:8000`, con proveedor de reglas y sesiones en memoria. Python 3.12.10; 199/199 pruebas, Ruff y pip check aprobados; Swagger, OpenAPI y `GET /api/v1/profiles` responden HTTP 200. Es validación independiente del backend, no prueba de integración frontend. No se reconsultó el servicio ni se modificó su worktree en este cierre. Gemini, OpenRouter y Supabase no se declaran verificados. La disponibilidad no acredita el adaptador, tipos generados, URL/CORS ni el flujo frontend integrado. No se habilita el CTA ni se sustituye el backend por fixtures de producción.

Puede avanzarse, tras autorización, en presentación aislada con la única carrera de ejemplo del contrato. El fixture ready válido con tres alternativas distintas requiere datos completos aprobados por Oscar; no se inventan ni duplican carreras. Los casos incompletos se prueban como negativos. 04.5.1 no acredita implementación ni cierra 04.5.
