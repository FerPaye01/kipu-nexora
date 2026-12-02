# Propuestas implementadas (fuera del plan)

Registro de decisiones que **no estaban** en `plan-backend.md`, `logica-orientacion.md` ni el contrato, y que se implementaron durante la construcción del backend. Cada una indica si la aprobó el equipo o si fue una interpretación menor tomada al implementar.

Si algo de aquí no les convence, se cambia en el archivo indicado y se actualiza esta lista.

| Marca | Significado |
|---|---|
| **Aprobada** | Se preguntó y el dueño del repo la aprobó (fecha) |
| **Interpretación** | El plan era ambiguo o no lo decía; se eligió la opción más literal o segura |

## Fase 0 · Andamiaje

| # | Qué | Marca | Dónde |
|---|---|---|---|
| 0.1 | Versiones exactas (`==`) en `requirements*.txt`, probadas con Python 3.12 | Interpretación | `backend/requirements*.txt` |
| 0.2 | Con `SESIONES_BACKEND=supabase` se exige `SUPABASE_URL` además de `SUPABASE_SECRET_KEY` | Interpretación | `backend/src/config.py` |
| 0.3 | Las rutas de `.env` se resuelven desde `backend/`, sin importar desde dónde se arranque | Interpretación | `backend/src/config.py` |
| 0.4 | `.gitattributes`: los `.bat` con fin de línea CRLF (Windows) y los `.sh` con LF | Interpretación | `.gitattributes` |
| 0.5 | Mensajes de los `.bat` sin tildes (la consola de Windows las muestra mal); `probar-backend.bat` hace `pause` al final | Interpretación | `backend/scripts/*.bat` |
| 0.6 | `/api/v1/health` responde por ahora solo `estado` y `contrato`; el resto llega en la Fase 3 | Aprobada (29-11) | `backend/src/main.py` |

## Fase 1 · Dominio y datos

| # | Qué | Marca | Dónde |
|---|---|---|---|
| 1.1 | **Porqué vacío:** si no aplica ninguna frase, se usa "Es una opción para explorar: todavía sé poco de lo que te gusta." | Aprobada (29-11) | `domain/explicaciones.py` |
| 1.2 | **Hipótesis confirmada:** entra siempre primera entre las 3, con su aviso de costo, aunque no tenga ruta pública (se trata como una fijada). Si la excluyen en S6, sale | Aprobada (29-11) | `domain/motor.py` |
| 1.3 | Extracción por reglas: una palabra encuentra sus terminaciones ("arte" → "artes"); si una frase está dentro de otra más larga, gana la larga ("redes sociales" no suma `redes`); si se nombran dos carreras, cuenta la primera (§4) y, si empiezan igual, la de nombre más largo | Interpretación | `domain/gustos.py` |
| 1.4 | El catálogo no arranca si una duración no es 3, 5, 6 o 7 años (la tabla de §3.7 solo cubre esas) o si hay ids repetidos | Interpretación | `adapters/outbound/catalogo_csv.py` |
| 1.5 | Completitud: responder "No sé" en ambición o presupuesto cuenta como dato conocido; saltar la preocupación no cuenta | Interpretación | `domain/motor.py` |
| 1.6 | Sin presupuesto (`None`) se trata como "No sé": P = 0 y el texto antepone "Con el presupuesto por confirmar: " | Interpretación | `domain/economia.py` |
| 1.7 | En S5 el aviso de primer paso va **antes** de "Con lo que me contaste, estas 3 opciones…" | Interpretación | `domain/explicaciones.py` |
| 1.8 | `alerta_o_consejo` queda vacío en una carrera "privada alcanzable" sin avisos (el formato final se decide en la Fase 3) | Interpretación | `domain/explicaciones.py` |
| 1.9 | Nuevo archivo `domain/demo.py` para pasar un perfil de demo al perfil del motor (§7.1); el puerto del catálogo suma `vocabulario()` y `cursos()` | Interpretación | `domain/demo.py`, `domain/puertos.py` |
| 1.10 | Listas en los textos: "a, b y c", y "e" antes de un sonido i ("datos e investigar") | Interpretación | `domain/explicaciones.py` |

**Resuelto (02-12):** se agregó "cara" como palabra completa a las preocupaciones por costo (ver D.1).

## Fase 2 · Banco y flujo

| # | Qué | Marca | Dónde |
|---|---|---|---|
| 2.1 | **Textos de S6** (ver tabla abajo) | Aprobada (01-12) | `domain/retroalimentacion.py` |
| 2.2 | **Frase del área en el porqué:** si la carrera es de un área que el estudiante eligió, se suma "Es del área que elegiste: {área}." después de la frase de gustos. Se mantiene el máximo de 3 frases, así que puede quedar fuera la de duración | Aprobada (01-12) | `domain/explicaciones.py` |
| 2.3 | La validación del banco vive en un solo lugar (`banco_yaml.py`); `scripts/validar_banco.py` ahora la usa (antes tenía su propia copia) | Interpretación | `adapters/outbound/banco_yaml.py`, `scripts/validar_banco.py` |
| 2.4 | La validación también revisa `efectos_si_salta`, que `requiere_carrera` sea booleano y que `rutas_sin_dilemas` tenga rutas válidas | Interpretación | `adapters/outbound/banco_yaml.py` |
| 2.5 | Al saltar una pregunta se aplican sus `efectos_si_salta` del banco (por ejemplo, saltar S2 lleva a exploración) | Interpretación | `domain/flujo.py` |
| 2.6 | `R_presion` se marca como ya preguntada tanto si la inserta S2 ("Mi familia quiere otra cosa") como si la dispara un mensaje ambiguo: no se pregunta dos veces | Interpretación | `domain/flujo.py` |
| 2.7 | El turno que trae las recomendaciones responde con estado `S5` (aunque la pregunta que llega sea `S6_feedback`), como en el ejemplo del contrato | Interpretación | `domain/flujo.py` |
| 2.8 | `career_id` en una pregunta que no es `feedback`, o `valor` en una que no es `notas_cursos`, se rechaza como respuesta inválida | Interpretación | `domain/flujo.py` |
| 2.9 | Nota comparativa de familia generalizada a partir del ejemplo de §5.4: "Coinciden en …" (si hay coincidencias), "Para el estudiante pesa más …; para la familia, …" (o solo uno de los dos lados) y siempre "Estas 3 opciones quedan bien para ambos." | Interpretación | `domain/familia.py` |
| 2.10 | Al retomar con código, la familia responde sus dilemas y después se vuelve a mostrar S8 | Interpretación | `domain/flujo.py` |

### Textos de S6 (2.1)

| Motivo | Texto |
|---|---|
| Muy cara | "Quité {nombre} y las que no tienen opción pública porque dijiste que es muy cara. Entra {nueva}, que tiene opción pública o con beca." (o "…que entra en tu presupuesto estimado.") |
| Muy larga | "Quité las de {d} años o más porque dijiste que {nombre} es muy larga. Entra {nueva}, que dura {d2} años." |
| Se ve muy difícil / No me veo ahí | "Quité {nombre} porque dijiste que se ve muy difícil / no te ves ahí. Entra {nueva}, que también encaja con lo que me contaste." |
| Si quedarían menos de 3 | "No quité {nombre}: quedarían menos de 3 opciones para comparar." |
| Me interesa | "Listo, {nombre} queda fija entre tus opciones." |
| Mi familia no la aceptaría | "Lo tengo en cuenta: al final te propongo verlo con tu familia." |
| Quiero saber más | "{nombre} dura {d} años. Requisitos: {requisitos}. Salidas laborales: {salidas}." |

Si entran varias carreras a la vez, se dice "Entran {a} y {b}." sin la razón corta.

## Fase 3 · API y sesiones

| # | Qué | Marca | Dónde |
|---|---|---|---|
| 3.1 | **`agent_message` en un turno normal repite el texto de la pregunta** (así un frontend v0.1, que no lee `pregunta`, sigue mostrando qué se pregunta). Al cerrar en S8: "Listo. Tus opciones quedan aquí para que las revises cuando quieras." Si se emite un código, se suma el aviso `codigo_retorno` del banco | Aprobada (01-12) | `application/servicio_orientacion.py` |
| 3.2 | **Solo "dinero" en S2:** se deja el orden del banco. La ruta queda en `directa` (por defecto), así que primero va "¿Qué carrera tienes en mente?" (se puede saltar) y después el presupuesto. La prueba 3 de §12 del plan se ajustó a eso | Aprobada (01-12) | `tests/test_flujos.py` |
| 3.3 | Orden con `message`: si el riesgo es explícito, se pausa y no se procesa nada más; si no, el texto responde la pregunta (o suma etiquetas) y, si es ambiguo, después se pone `R_presion` adelante | Interpretación | `application/servicio_orientacion.py` |
| 3.4 | Un turno puede traer `message`, `respuesta` y `current_profile` a la vez (v0.1 mandaba `message` con `current_profile`); se procesan en ese orden | Interpretación | `application/servicio_orientacion.py` |
| 3.5 | `updated_profile`: `preferencia` y `preocupacion` usan las etiquetas de `S3_ambicion` y `S3_preocupacion` del banco; `intereses`, los textos del catálogo (orden alfabético, máximo 10). Todos los campos del `Perfil` son opcionales, porque la respuesta solo trae lo que se sabe | Interpretación | `adapters/inbound/http/mapeo.py`, `esquemas.py` |
| 3.6 | Errores: textos de `mensaje` propios; el conflicto de versión responde 409 `pregunta_desfasada` con `detalle.pregunta_pendiente`; códigos extra `cuerpo_muy_grande` (413), `ruta_no_encontrada` (404) y `metodo_no_permitido` (405). Los 422 listan campo y motivo, nunca el valor enviado | Interpretación | `adapters/inbound/http/errores.py` |
| 3.7 | Eventos: las notas se guardan como `curso=nota`; en `feedback` se suma el `career_id` a los códigos; hay un evento `recomendacion` cada vez que cambian las opciones mostradas; se registran después de guardar la sesión; nada si hubo aviso de riesgo ni en preguntas `R_` | Interpretación | `application/servicio_orientacion.py` |
| 3.8 | Límites: un turno sin `session_id` cuenta como sesión nueva (por IP); con `session_id`, como turno de esa sesión. El 413 se revisa por la cabecera y también al leer el cuerpo | Interpretación | `adapters/inbound/http/rutas.py`, `limites.py` |
| 3.9 | Si un código de retorno nuevo coincide con el de otra sesión, se genera otro | Interpretación | `application/servicio_orientacion.py` |
| 3.10 | El aviso de primer paso también va en `alerta_o_consejo` de cada recomendación cuando aplica | Interpretación | `adapters/inbound/http/mapeo.py` |

**Idea pendiente para el equipo:** el presupuesto lo sabe mejor la familia que un adolescente. Hoy se pregunta al estudiante como estimado (§3.3); se podría mover o repetir en el modo familia. Es un cambio de diseño, no se hizo.

## Fase 4 · IA, privacidad y riesgo

| # | Qué | Marca | Dónde |
|---|---|---|---|
| 4.1 | `GEMINI_MODEL` y `OPENROUTER_MODEL` son obligatorios con su proveedor: la app no arranca sin ellos. No se puso un modelo por defecto para no inventar el nombre del modelo gratuito vigente (pregunta abierta del plan §15) | Interpretación | `config.py`, `.env.example` |
| 4.2 | Las reglas comunes de §6.6 (límite de tiempo, respaldo, filtros, riesgo combinado y guardas) viven en una base `AgenteConRespaldo` dentro de `ia_reglas.py`; Gemini y OpenRouter solo implementan la llamada. El cargador de `riesgo-palabras.yaml` está junto al de sinónimos | Interpretación | `adapters/outbound/ia_reglas.py`, `catalogo_csv.py` |
| 4.3 | De lo que extrae la IA se quitan duplicados y se dejan como máximo 6 etiquetas (el máximo del prompt) | Interpretación | `adapters/outbound/ia_reglas.py` |
| 4.4 | Solo se reformula el texto de la pregunta (y `agent_message` cuando repite la pregunta, por 3.1). Nunca las preguntas `R_` del protocolo de riesgo ni los mensajes de S5, S6 o pausa | Interpretación | `application/servicio_orientacion.py` |
| 4.5 | Guarda de cifras: los números se comparan sin separadores ("2,400" = "2400"). Una reformulación vacía también se descarta | Interpretación | `adapters/outbound/ia_reglas.py` |
| 4.6 | El riesgo por palabras se busca en el texto ya enmascarado (la máscara no toca esas frases) | Interpretación | `application/servicio_orientacion.py` |
| 4.7 | Máscara en este orden: correos, celulares (9 dígitos que empiezan con 9, con espacios o guiones) y DNI (8 dígitos exactos, no partes de números más largos) | Interpretación | `domain/privacidad.py` |
| 4.8 | Los logs de IA solo dicen el tipo de error del proveedor; nunca el texto del estudiante ni la respuesta del modelo. Ambos proveedores se llaman con `temperature` 0 | Interpretación | `adapters/outbound/ia_*.py` |
| 4.9 | Gemini se llama con `response_json_schema` (JSON Schema completo) y no con `response_schema`, que rechaza `additionalProperties` con un error 400. Se encontró al probar con una clave real (01-12) | Verificado (01-12) | `adapters/outbound/ia_gemini.py` |

**Recordatorio del plan:** la lista de `riesgo-palabras.yaml` es inicial y **la tiene que revisar alguien del equipo** (§15). También falta confirmar la ruta de marcado de la Línea 113.

## Fase 5 · Entrega

| # | Qué | Marca | Dónde |
|---|---|---|---|
| 5.1 | `docs/openapi.json` se sube al repo y una prueba falla si quedó desactualizado frente a los esquemas | Interpretación | `scripts/exportar_openapi.py`, `tests/test_zero_pii.py` |
| 5.2 | El exportador siempre usa `LLM_PROVIDER=reglas` y no lee `.env`: el contrato no depende de las claves de nadie | Interpretación | `scripts/exportar_openapi.py` |
| 5.3 | La revisión Zero-PII quedó como prueba: cada campo de texto de `Sesion`, `Perfil` y `EventoAnonimo` está en una lista revisada con su motivo, y otra prueba confirma que el texto del estudiante no llega a los logs | Interpretación | `tests/test_zero_pii.py` |
| 5.4 | Se comprobó que `npx openapi-typescript@7.4.4 ../docs/openapi.json` genera los tipos (502 líneas) | Verificado (01-12) | — |

## Fase 6 · Opcional (Supabase y reporte)

| # | Qué | Marca | Dónde |
|---|---|---|---|
| 6.1 | **Reporte con 3 tablas:** por pregunta (sesiones, % que saltó, % lento >60 s), por opción elegida y dónde abandonan (último evento antes de irse, sin llegar a S8). Celdas con menos de 5 sesiones → `<5`; sus porcentajes no se muestran | Aprobada (01-12) | `scripts/reporte_agregado.py` |
| 6.2 | **Con `SESIONES_BACKEND=supabase`, los eventos también van a Supabase** (tabla `eventos` de §6.7), porque en un servicio gratuito el disco suele borrarse. Sin Supabase siguen en `var/eventos.jsonl` | Aprobada (01-12) | `adapters/outbound/eventos_supabase.py`, `main.py` |
| 6.3 | Supabase se usa por su API REST (PostgREST) con `httpx`, sin SDK nuevo | Interpretación | `adapters/outbound/sesiones_supabase.py` |
| 6.4 | La clave va en la cabecera `apikey`; además en `Authorization: Bearer` solo si es un JWT (claves antiguas). Las claves secretas nuevas (`sb_secret_…`) van solo en `apikey` | Interpretación (a confirmar con una base real) | `adapters/outbound/sesiones_supabase.py` |
| 6.5 | Las sesiones vencidas no se devuelven y se borran de la tabla como máximo una vez por hora (privacidad: no se acumulan) | Interpretación | `adapters/outbound/sesiones_supabase.py` |
| 6.6 | Si guardar un evento en Supabase falla, el turno sigue (el evento se pierde y queda un aviso en el log, sin datos del evento) | Interpretación | `adapters/outbound/eventos_supabase.py` |
| 6.7 | El SQL de §6.7 quedó en `scripts/supabase-esquema.sql`, tal cual el plan | Interpretación | `scripts/supabase-esquema.sql` |

**No probado contra una base real:** las pruebas usan un Supabase falso en memoria. Con un proyecto de Supabase real hay que ejecutar el SQL y hacer un recorrido hasta el código de retorno, reiniciar y retomarlo.

## Ajustes al contrato de `main` (commit `8e60041`, integrado el 01-12)

| # | Qué | Marca | Dónde |
|---|---|---|---|
| C.1 | **Nombre del esquema:** se queda `TurnoRespuesta` (español, como pide `CLAUDE.md` y como nombra el frontend). Se corrigió en el plan la mención a `TurnResponse` | Aprobada (01-12) | `docs/plan-backend.md` §12 |
| C.2 | Cada opción de `pregunta` trae `requiere_carrera`: `true` solo en las opciones de `feedback` que lo piden (todas salvo "Listo, sigamos"); `false` en el resto | Interpretación (del contrato) | `adapters/inbound/http/esquemas.py`, `mapeo.py` |
| C.3 | Nueva invariante antes de responder: una pregunta `feedback` solo llega con `status = ready` | Interpretación (del contrato) | `adapters/inbound/http/mapeo.py` |
| C.4 | `docs/ejemplos/` (7 JSON) lo genera el mismo `scripts/exportar_openapi.py` con el backend real; la prueba los valida de forma estricta (ni campos de más ni de menos). `session_id` y los códigos cambian en cada exportación | Interpretación | `scripts/exportar_openapi.py`, `tests/test_contrato.py` |

## Integración con el frontend y Gemini real (02-12)

| # | Qué | Marca | Dónde |
|---|---|---|---|
| I.1 | **El 409 trae el turno vigente:** `detalle` lleva `pregunta_pendiente` y `turno` (la misma forma que una respuesta normal), para que el frontend se resincronice. Usa el texto base de la pregunta: en el camino de error no se llama a la IA. Pedido por Miguel | Aprobada (02-12) | `adapters/inbound/http/errores.py`, `application/servicio_orientacion.py` |
| I.2 | **Reintentos:** si se pierde la respuesta HTTP y el frontend reintenta un turno ya aplicado, recibe 409 con el turno vigente; nunca se procesa dos veces | Aprobada (02-12) | `tests/test_contrato.py` |
| I.3 | **Guardas extra de la reformulación (opción B):** (1) no se reformulan S0 (aviso de privacidad) ni las preguntas de texto libre (`permite_texto`), que llevan "No pongas tu nombre"; (2) se descarta si el texto base tiene tildes y el nuevo no tiene ninguna; (3) se descarta si agrega un término de estudios que el base no tenía: universidad, instituto, técnico, examen, admisión, pensión o beca | Aprobada (02-12) | `adapters/outbound/ia_reglas.py`, `application/servicio_orientacion.py` |

**Resultado con Gemini real (`gemini-3.1-flash-lite`, 02-12), 24 preguntas:** 14 pasaron, 2 se descartaron (agregaban "universidad") y 8 dieron tiempo agotado o error del servidor (con `IA_TIMEOUT_SEGUNDOS=6`), así que quedó el texto del banco. Entre las que pasaron hay algunas flojas: a S7_compartir le faltan tildes (el texto base no tenía ninguna, así que la guarda no aplica) y S7_familia_gusto_vs_viabilidad le habla al estudiante cuando la pregunta es para la familia. **Recomendación para la demo:** `IA_REFORMULAR=false` (la IA sigue extrayendo gustos del texto libre). La reformulación queda para mejorar después.

**Pedidos de Miguel que siguen abiertos:** recuperar las elecciones anteriores al retomar (un `historial` de `{pregunta_id, codigos}`; cambia el contrato, a decidir) y si se devuelven las `fortalezas` (hoy no: el plan no las usa).

## Decisiones del equipo (02-12)

| # | Qué | Marca | Dónde |
|---|---|---|---|
| D.1 | **"cara" cuenta como preocupación por costo**, buscada como palabra completa (no salta con "carácter" ni "caramelo"). P01 ("que la universidad sea muy cara") ahora tiene `costo`. Puede fallar con "cara" de rostro o con groserías: **mejora futura**, que la IA verifique el sentido | Aprobada (02-12) | `domain/demo.py` |
| D.2 | **La lista de riesgo queda como está para la v1** (completa para el tiempo disponible y abierta a mejoras). Falsas alarmas conocidas: "abuso" ("abuso de confianza") y "cortarme" ("cortarme el pelo"). No son graves, porque ante una alarma Nexi pregunta, no concluye | Aprobada (02-12) | `data/riesgo-palabras.yaml` |
| D.3 | **Línea 113, opción 5:** la ficha oficial ([gob.pe/555](https://www.gob.pe/555)) la lista en el menú principal ("Opción 5: Salud mental"), gratuita y 24 h. Un sitio no oficial dice que primero se marca la 3; manda la fuente oficial. Se deja el texto del banco | Verificado (02-12) | `data/banco-preguntas.yaml` (avisos) |

### Enlaces para el cierre (S8), los muestra el frontend
| Opción de S8 | Enlace oficial | Nota |
|---|---|---|
| `mi_carrera` · "Ver más información en Mi Carrera (MTPE)" | https://micarrera.trabajo.gob.pe | Plataforma oficial del MTPE (test vocacional, carreras, becas) |
| `sovio` · "Pedir orientación gratuita en SOVIO (MTPE)" | No hay una página propia de SOVIO. Se entra por el módulo "Apoyo vocacional" de https://micarrera.trabajo.gob.pe | Contacto oficial: orientacionvocacional@trabajo.gob.pe (carta de servicios del MTPE). No se inventó ninguna dirección |

## NEXI Challenges antes de recomendar (02-12)

| # | Qué | Marca | Dónde |
|---|---|---|---|
| R.1 | **Pregunta nueva `S3_reto`** (`opcion_multiple`, se puede saltar) al final del plan S3 de exploración, información, conflicto y directa (no en `corta`, que es la ruta de pocas preguntas). Pedido de Miguel: que los retos sean evidencia de intereses antes de recomendar | Aprobada (02-12) | `backend/data/banco-preguntas.yaml` |
| R.2 | **Traducción a gustos:** `logica_conecta` → resolver problemas, analizar · `espacial_disena` → diseño, construcción · `emprende_primer` → emprender, negocios · `resolver` → resolver problemas · `crear` → creatividad · `decidir` → ninguna (ver R.5) · `planificar` → organizar. Solo suma gustos (G), nunca capacidad: no se evalúa ni se penaliza | Aprobada (02-12) | `backend/data/banco-preguntas.yaml` |
| R.3 | El frontend decide cuándo un reto "le gustó" (por ejemplo, disfrute ≥ 4 o "lo repetiría: sí") y envía solo códigos. Texto de la pregunta: "¿Qué retos de NEXI disfrutaste y qué te gustó más de ellos?" | Interpretación | `docs/api-contract.md` (sección `S3_reto`) |
| R.4 | No cambia el contrato ni `/openapi.json`: usa tipos y campos existentes. El banco pasa de 30 a 31 preguntas | Verificado (02-12) | — |
| R.5 | **`decidir` no suma etiquetas** (pedido de Miguel: decidir no es lo mismo que liderar). El catálogo no tiene "estrategia" ni "toma de decisiones"; el código se acepta y queda en el registro anónimo, para conectarlo si un día existe esa etiqueta | Aprobada (02-12) | `backend/data/banco-preguntas.yaml` |
| R.6 | **Sin peso artificial:** los gustos del perfil son un conjunto, así que una etiqueta que llega por varios códigos cuenta una sola vez en G | Verificado (02-12) | `domain/flujo.py`, `tests/test_recorridos.py` |

## Cierre: ajustes pedidos por el frontend (02-12)

| # | Qué | Marca | Dónde |
|---|---|---|---|
| F.1 | **Bug corregido:** al retomar una sesión familiar a medias se repetían los 3 dilemas de la familia (y sus puntos se sumaban dos veces). Ahora siguen solo los que faltan. Reportado por Miguel | Verificado (02-12) | `domain/flujo.py` (`preparar_retorno`), `tests/test_recorridos.py` |
| F.2 | **El 409 declara `detalle.turno` en el OpenAPI:** esquema propio `ErrorDesfasada` (con `pregunta_pendiente` y `turno: TurnoRespuesta`) | Aprobada (02-12) | `adapters/inbound/http/esquemas.py`, `rutas.py` |
| F.3 | **`IA_REFORMULAR=false` por defecto** (acordado por el equipo para la demo): Gemini sigue interpretando el texto libre; las preguntas se muestran tal como están en el banco, sin la espera de la reformulación | Aprobada (02-12) | `config.py`, `.env.example` |

**Supabase real: validado el 02-12.** Con el proyecto real (esquema y permisos de `backend/scripts/supabase-esquema.sql`): recorrido en familia diferida hasta el código, la familia responde 1 de 3 dilemas, una app nueva sin memoria retoma la misma sesión en el 2.º dilema y termina con la nota comparativa. La sesión y 25 eventos anónimos quedaron en la base, sin texto libre. Para Render se usa `SESIONES_BACKEND=supabase`, porque el plan gratuito reinicia el servidor.
| F.4 | **Permisos de Supabase en el script:** los proyectos nuevos no dan permisos a `service_role` sobre tablas creadas por SQL (la API respondía 403 `permission denied`). Se agregaron los `grant` justos (sesiones: leer, crear, actualizar y borrar; eventos: leer y crear). Ningún permiso para `anon` ni `authenticated`. Encontrado al consultar el proyecto real | Verificado (02-12) | `backend/scripts/supabase-esquema.sql` |
