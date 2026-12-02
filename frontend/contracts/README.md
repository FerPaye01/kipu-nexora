# Copia contractual provisional · 04.4.2

- Fuente: `d301f24:docs/openapi.json`, contrato v0.2 del backend.
- Copia sin modificaciones: `d301f24/openapi.json`. Los seis JSON de `examples/` proceden de `d301f24:docs/ejemplos/`, sin editar. Se usan exclusivamente en pruebas; no se importan desde la aplicación.
- Generador: `openapi-typescript@7.4.4`, dependencia de desarrollo exacta; TypeScript 5.x requerido. Herramienta contemplada en `docs/api-contract.md` y `docs/plan-backend.md`; versión autorizada en 04.4.2.
- Desde `frontend/`: `npm ci`, `npm run api:generate`, `npm run api:check`. La comprobación genera en memoria y falla ante diferencias, sin escribir archivos. Los tipos quedan en `src/shared/api/tipos.ts`; no editarlos manualmente.

## Limitación reproducible del generador

La versión 7.4.4 convierte `Respuesta.valor.patternProperties` en `Record<string, never>`. El script proyecta **solo ese nodo en memoria** a un diccionario cuyos valores se toman del propio esquema. No modifica la copia ni escribe un DTO a mano. Verifica la expresión esperada y falla si cambia la estructura. TypeScript no expresa la restricción regex de las claves: el adaptador verifica `^[a-z0-9_]{1,40}$`, pertenencia a las opciones y notas válidas. Tampoco sustituye validación HTTP/Pydantic de formatos, rangos o cargas externas. Se usa `--default-non-nullable false` para conservar como opcionales las propiedades que OpenAPI no declara requeridas aunque tengan default; el adaptador aplica los defaults documentados de aviso y opción.

## Revisión de la proyección de `patternProperties` (04.4.4)

En el esquema original, `Respuesta.valor` declara `patternProperties` (`^[a-z0-9_]{1,40}$` → `AD|A|B|C|no_se`) **sin** `additionalProperties`. En JSON Schema eso acepta claves que no cumplen el patrón, con cualquier valor.

La proyección asigna el esquema de valores a `additionalProperties`. Por eso el tipo generado es **más estricto**, no más débil: toda clave debe tener una nota válida. Solo afecta a la **solicitud**, que construye el adaptador, el cual además verifica el patrón de claves y su pertenencia a las opciones. No interviene en la validación de respuestas. No se modifica la copia del contrato.

## Reconciliación al integrar ramas

Cuando `docs/openapi.json` esté integrado y revisado, comparar su contenido con esta copia y el esquema servido. Cambiar la entrada del script a la ubicación canónica, regenerar, revisar diferencias y ejecutar las pruebas antes de retirar la copia provisional. Reubicar igualmente los ejemplos o referenciar los canónicos. No actualizar automáticamente desde el servidor ni desde una rama móvil.

## Adaptadores y límites

`src/features/orientation/model/adaptador.ts` importa únicamente tipos generados. Conserva pregunta, permisos, límites, recomendaciones ordenadas, procedencia y avisos; no decide riesgos ni cambia `status`. `PerfilVista` recibe solo intereses, fortalezas declaradas, notas oficiales y presupuesto (incluido cero). No reconstruye prioridades, preocupaciones ni historial. Los metadatos de familia y retorno se conservan fuera del turno visible para 04.4.6–7. `quick_replies` no sustituye opciones identificadas ni permite reconstruir preguntas.

La solicitud se construye con una lista explícita de propiedades. Texto corto usa únicamente `message`; omisión usa respuesta vacía autorizada; texto adicional con selección cerrada se rechaza hasta acordar su semántica. Notas mantienen `no_se` en la solicitud; el perfil solo muestra notas declaradas que devuelve el backend. Feedback usa `requiere_carrera` y las recomendaciones del turno actual; su pertenencia y validez final siguen bajo autoridad backend.

Desde 04.4.4, el cliente HTTP (`src/shared/api/cliente.ts`) valida en tiempo de ejecución cada respuesta (`validacion.ts`) antes de entregarla a los adaptadores. Sigue sin haber gateway real ni recuperación 409. No se reintentan turnos automáticamente; idempotencia, sincronización tras 409 y reanudación pendiente requieren coordinación contractual.

## Extensión 409 con turno vigente (backend 6f275ba)

- `6f275ba` (commit `71e8c5d`) agrega `error.detalle.turno` al 409 `pregunta_desfasada`: el `TurnoRespuesta` vigente completo. Ejemplo copiado sin editar en `6f275ba/examples/error-409.json`.
- **Discrepancia:** ni `docs/openapi.json` de 6f275ba ni el `/openapi.json` servido lo describen. Ambos son idénticos a `d301f24/openapi.json`, donde `ErrorDetalle.detalle` es un objeto libre. La copia contractual no se altera y los tipos generados no cambian.
- **Extensión explícita** en `src/shared/api/validacion.ts` (`vErrorRespuesta`): `turno` se conserva solo si el código es `pregunta_desfasada`, valida íntegro con `vTurnoRespuesta` y su `pregunta.id` coincide con `pregunta_pendiente`. En cualquier otro caso se descarta.
- **Gateway:** adopta el turno solo si su `session_id` es el de la sesión en curso. No reintenta el envío rechazado. El controlador retira la respuesta no aceptada y no añade historial. Sin turno válido, el 409 mantiene el bloqueo anterior: hay que empezar de nuevo.
- El POST incierto (red, tiempo agotado, 5xx o respuesta ilegible) sigue sin reintento: el 409 no implica idempotencia general.
- **Pendiente del backend:** declarar `detalle.turno` en el OpenAPI para retirar esta extensión.
