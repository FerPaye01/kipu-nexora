# Contrato de API v0.2 (compatible con v0.1)

> **Estado:** aceptado por backend el 29-11-2026; pendiente de revisión del frontend (sobre todo el tipo `swipe`).

Base: `/api/v1`. JSON en UTF-8. Frontend ↔ Backend.

- **Fuente de verdad:** los modelos Pydantic del backend. FastAPI publica el contrato en `/openapi.json` y la documentación interactiva en `/docs`.
- **Frontend:** genera sus tipos TypeScript desde `/openapi.json` (por ejemplo, con `openapi-typescript` o `@hey-api/openapi-ts`). No se escriben a mano.
- **Este documento:** explica reglas y trae ejemplos. Si algo no coincide con `/openapi.json`, manda `/openapi.json` y se corrige este documento.

## Cambios frente a v0.1

Nada se quita: lo que funcionaba con v0.1 sigue funcionando.

- Request: se agregan `modo` y `respuesta`. `message` y `current_profile` pasan a ser opcionales.
- Response: se agregan `session_id`, `estado`, `pregunta`, `aviso` y `codigo_retorno`. Cada recomendación agrega `estado_economico`.
- `quick_replies` se mantiene por compatibilidad; el frontend nuevo usa `pregunta.opciones`.
- Endpoints nuevos: `GET /health` y `POST /orientation/resume`. Se documenta la forma de `GET /profiles`.
- 9 tipos de pregunta, incluido `swipe` para las tarjetas de gustos.

## Idea central: el backend define el formulario

El frontend no decide qué preguntar. Cada respuesta del backend trae la siguiente `pregunta` como datos (tipo, texto y opciones con código), y el frontend la dibuja con un componente genérico según su `tipo`. Así:

- la lógica queda en el backend (ADR 0003);
- cambiar el banco de preguntas no obliga a tocar el frontend;
- las respuestas viajan como códigos, que es lo que guarda el registro anónimo (Zero-PII).

`texto` y `agent_message` pueden venir reformulados por la IA. `opciones` y sus códigos **nunca** los cambia la IA.

## Endpoints

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/api/v1/health` | Estado del servicio y versión del catálogo |
| `GET` | `/api/v1/profiles` | Los 10 perfiles ficticios `P01`–`P10` para la demo |
| `POST` | `/api/v1/orientation/turn` | Un turno del flujo |
| `POST` | `/api/v1/orientation/resume` | Retomar una sesión con código de retorno |

## `GET /api/v1/profiles`

Lista de los 10 perfiles ficticios oficiales, tal como vienen en `manantial-perfiles.csv`:

```json
[
  {
    "id": "P01",
    "edad": 16,
    "grado": "5.° de secundaria",
    "ciudad": "Lima",
    "intereses": ["tecnología", "programar", "videojuegos"],
    "fortalezas": ["lógica", "paciencia"],
    "notas": { "Matemática": "AD", "Comunicación": "A", "Ciencia y Tecnología": "A", "Ciencias Sociales": "B", "Inglés": "A", "Arte y Cultura": "B", "Educación para el Trabajo": "B" },
    "presupuesto_mensual_soles": 800,
    "preferencia": "carrera corta para trabajar pronto",
    "preocupacion": "que la universidad sea muy cara"
  }
]
```

Para usar uno en la demo, el frontend lo envía como `current_profile` (sin `id` ni `ciudad`).

## `POST /api/v1/orientation/turn`

### Request

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| `session_id` | UUID v4 o `null` | No | `null` en el primer turno: el backend crea la sesión. Un UUID v4 desconocido con `message` o `current_profile` también crea sesión (compatibilidad v0.1); con `respuesta`, error 404 |
| `modo` | `solo` \| `familia_vivo` \| `familia_diferida` | No | Solo se lee en el primer turno. Si llega, se salta la pregunta `S0_modo`; si no, se pregunta |
| `respuesta` | `Respuesta` | No | Respuesta a la `pregunta` pendiente |
| `message` | texto | No | 1–500 caracteres. Pasa por el filtro de privacidad. **No se guarda** |
| `current_profile` | `Perfil` | No | Solo para la demo (`P01`–`P10`): salta directo a la recomendación |

Después del primer turno, cada turno debe traer `respuesta`, `message` o `current_profile`.

#### `Respuesta`

| Campo | Tipo | Regla |
|---|---|---|
| `pregunta_id` | texto | Debe ser la pregunta pendiente de esa sesión; si no, error 409 |
| `codigos` | lista de textos | Cada código existe en `pregunta.opciones`; cantidad entre `min_selecciones` y `max_selecciones` |
| `valor` | objeto o `null` | Solo para `notas_cursos`: código de curso → `AD`, `A`, `B`, `C` o `no_se` |
| `career_id` | texto o `null` | Solo para `feedback`; debe existir en el catálogo |

#### `Perfil` (igual que v0.1, con reglas)

| Campo | Tipo | Regla |
|---|---|---|
| `edad` | entero | 13–19 |
| `grado` | texto | `4.° de secundaria` o `5.° de secundaria` |
| `intereses` | lista de textos | Máximo 10; cada uno ≤ 40 caracteres |
| `fortalezas` | lista de textos | Máximo 10; cada uno ≤ 40 caracteres |
| `notas` | objeto curso → nota | Solo cursos oficiales; nota `AD`, `A`, `B` o `C` |
| `presupuesto_mensual_soles` | entero | 0–10 000 |
| `preferencia` | texto | ≤ 120 caracteres |
| `preocupacion` | texto | ≤ 120 caracteres |

Cursos oficiales (los 7 del catálogo): Matemática, Comunicación, Ciencia y Tecnología, Ciencias Sociales, Inglés, Arte y Cultura, Educación para el Trabajo. En `Perfil.notas` se usan esos nombres (como en v0.1); en `respuesta.valor`, sus códigos: `matematica`, `comunicacion`, `ciencia_y_tecnologia`, `ciencias_sociales`, `ingles`, `arte_y_cultura`, `educacion_para_el_trabajo`.

### Response

| Campo | Tipo | Regla |
|---|---|---|
| `session_id` | UUID v4 | Siempre presente |
| `status` | `questioning` \| `ready` | Igual que v0.1 |
| `estado` | `S0` … `S8` | Estados de `logica-orientacion.md`. Las preguntas del protocolo de riesgo (`R_…`) mantienen el último estado mostrado |
| `profile_completeness` | entero | 0–100 |
| `updated_profile` | `Perfil` | Lo que el backend sabe hasta ahora |
| `agent_message` | texto | Lo que dice Nexi en este turno |
| `pregunta` | `Pregunta` o `null` | La siguiente pregunta |
| `quick_replies` | lista de textos | Etiquetas de `pregunta.opciones` (compatibilidad) |
| `recommendations` | lista de `Recomendacion` | Vacía mientras `status = questioning` |
| `family_comparison_note` | texto o `null` | Igual que v0.1 |
| `aviso` | `Aviso` o `null` | Protocolo de riesgo |
| `codigo_retorno` | texto o `null` | Cuando la sesión se puede retomar |

**Invariantes** (el backend las verifica antes de responder):

- `status = questioning` ⇒ `pregunta` no es `null` y `recommendations` está vacía.
- `status = ready` ⇒ `recommendations` trae **al menos 3** carreras del catálogo, cada una con `origen_dato`, `por_que_encaja_estudiante` y `estado_economico`.
- Una pregunta `feedback` (`S6_feedback`) solo llega con `status = ready`, junto con las recomendaciones a las que se refiere. Desde S5, `ready` puede traer pregunta (S6, S7 u S8) o `null` al cerrar.
- Si llega un `aviso` de riesgo, la orientación se pausa y `pregunta` ofrece seguir o "No quiero hablar de esto".

#### `Pregunta`

| Campo | Tipo | Regla |
|---|---|---|
| `id` | texto | Estable: `S0_…` a `S8_…`, o `R_…` en el protocolo de riesgo. Ejemplo: `S2_dificultad` |
| `tipo` | ver "Tipos de pregunta" | |
| `texto` | texto | Lo que se muestra |
| `ayuda` | texto o `null` | Pista corta, por ejemplo "Puedes elegir hasta 2" |
| `opciones` | lista de `Opcion` | `codigo`, `etiqueta`, `descripcion` (opcional) y `requiere_carrera` (booleano: `true` si la opción necesita `career_id`; solo pasa en `feedback`, salvo en "Listo, sigamos") |
| `min_selecciones` | entero | ≥ 0 |
| `max_selecciones` | entero | ≥ `min_selecciones` |
| `permite_saltar` | booleano | Si se puede omitir (se envía `codigos: []`) |
| `permite_texto` | booleano | Si además acepta `message` |

#### Tipos de pregunta

| `tipo` | Se ve como | Qué envía el frontend |
|---|---|---|
| `opcion_unica` | Botones; se elige 1 | `codigos: ["x"]` |
| `opcion_multiple` | Botones; se elige entre el mínimo y el máximo | `codigos: ["x", "y"]` |
| `escala_5` | 5 botones etiquetados en fila | `codigos: ["1"]` … `["5"]` |
| `rango_presupuesto` | Botones de rangos | `codigos: ["700_1200"]` |
| `notas_cursos` | Los 7 cursos con AD, A, B, C o "No sé" | `valor: {"matematica": "AD", ...}` |
| `dilema` | Dos tarjetas: A o B | `codigos: ["a"]`, `["b"]` o `["igual"]` |
| `texto_corto` | Caja de texto opcional | `message` |
| `feedback` | Tarjetas con motivos | `codigos: ["muy_cara"]` y `career_id` (salvo en "Listo, sigamos") |
| `swipe` | Tarjetas de una en una: me gusta o paso | `codigos: ["programar", "diseno"]` (las que le gustaron; puede ser `[]`) |

Códigos de `rango_presupuesto` (decididos el 29-11; ver `logica-orientacion.md` §3.3): `hasta_700`, `700_1200`, `1200_1800`, `mas_1800`, `no_se`. El backend usa el límite bajo de cada rango.

#### Pregunta `S3_reto` (NEXI Challenges, aprobada el 02-12)

Los NEXI Challenges forman parte de la exploración **antes** de recomendar. No cambia el contrato: es una pregunta más del banco, de tipo `opcion_multiple`, que llega al final de S3 (antes de los dilemas) en todas las rutas salvo `corta`.

- Cuando llega `pregunta.id == "S3_reto"`, el frontend muestra los retos y, con la reflexión del estudiante, responde `respuesta: { pregunta_id: "S3_reto", codigos: [...] }`. Si no jugó, la salta con `codigos: []`.
- Códigos: el id de cada reto que **le gustó** (`logica_conecta`, `espacial_disena`, `emprende_primer`) y sus respuestas a "¿Qué te gustó más?" (`resolver`, `crear`, `decidir`, `planificar`). El frontend decide cuándo un reto cuenta como "le gustó" (por ejemplo, disfrute ≥ 4 o "lo repetiría: sí"). `nada_especial` no se envía.
- En el motor, cada código **solo suma gustos** (G), nunca capacidad: no hay puntajes ni penalizaciones.
- Los gustos se suman **sin repetir**: si dos códigos traen la misma etiqueta (por ejemplo `logica_conecta` y `resolver`), cuenta una sola vez.

| Código | Suma estas etiquetas |
|---|---|
| `logica_conecta` | `resolver_problemas`, `analizar` |
| `espacial_disena` | `diseno`, `construccion` |
| `emprende_primer` | `emprender`, `negocios` |
| `resolver` | `resolver_problemas` |
| `crear` | `creatividad` |
| `decidir` | ninguna: el catálogo no tiene "estrategia" ni "toma de decisiones" (se acepta y queda en el registro anónimo) |
| `planificar` | `organizar` |

#### `Recomendacion`

Igual que v0.1, más:

| Campo | Tipo | Regla |
|---|---|---|
| `estado_economico` | `privada_alcanzable` \| `publica_o_beca` \| `sin_ruta_publica` | Calculado con el presupuesto |

#### `Aviso`

| Campo | Tipo | Regla |
|---|---|---|
| `tipo` | `riesgo` | |
| `texto` | texto | Mensaje de cuidado, sin diagnóstico |
| `lineas` | lista de `{nombre, descripcion}` | Línea 113 (opción 5, salud mental) y Línea 100 (violencia familiar). Verificar la ruta de marcado antes de la demo |

## `POST /api/v1/orientation/resume`

Request: `{ "codigo_retorno": "K7M2QX" }`

- Formato: 6 caracteres de `A–Z` y `2–9`, sin `I`, `O`, `0` ni `1`.
- Responde igual que `turn`: el estado actual y la pregunta pendiente.
- Vence a los 7 días. Necesita persistencia (Supabase); en memoria se pierde al reiniciar.
- Límite de intentos por minuto en memoria, sin guardar la IP.

## Errores

Formato único:

```json
{ "error": { "codigo": "pregunta_desfasada", "mensaje": "Texto para mostrar", "detalle": {} } }
```

| HTTP | `codigo` | Cuándo |
|---|---|---|
| 404 | `sesion_no_encontrada` | Llega `respuesta` para una sesión que no existe o venció (por ejemplo, tras reiniciar el servidor) |
| 404 | `codigo_no_encontrado` | Código de retorno inválido o vencido |
| 409 | `pregunta_desfasada` | Se respondió una pregunta que no es la pendiente; `detalle` trae la pendiente |
| 422 | `validacion` | Tipos, rangos o códigos inválidos; `detalle` lista los campos |
| 429 | `demasiadas_solicitudes` | Límite por sesión, configurable (protege la cuota gratuita de IA) |

Si la IA falla o tarda, el turno sigue con el texto base: **nunca** es un error para el frontend.

## Validaciones por capa

| Capa | Qué valida | Dónde |
|---|---|---|
| 1. Frontend | Solo experiencia: no dejar enviar sin elegir lo mínimo. No es seguridad | Componentes |
| 2. Esquema | Tipos, rangos, listas cerradas y largo de texto → 422 | Pydantic (FastAPI) |
| 3. Sesión | La sesión existe; la respuesta es de la pregunta pendiente; los códigos son válidos para esa pregunta → 404 / 409 / 422 | Capa de aplicación |
| 4. Dominio | ≥ 3 opciones; carreras solo del catálogo; `origen_dato`; estado económico | Dominio |
| 5. Salida de la IA | JSON con esquema; tags del vocabulario controlado; si falla → texto base | Adaptador de IA |
| 6. Privacidad | Se ocultan DNI, teléfonos y correos en `message` antes de la IA; `message` no se guarda | Filtro de privacidad |

## Ejemplos

### Turno con pregunta (`questioning`)

Request:

```json
{
  "session_id": "6f1c2a9e-3b7d-4c51-9a0e-2d8f4b6c1e73",
  "respuesta": { "pregunta_id": "S1_confianza", "codigos": ["2"], "valor": null, "career_id": null }
}
```

Response:

```json
{
  "session_id": "6f1c2a9e-3b7d-4c51-9a0e-2d8f4b6c1e73",
  "status": "questioning",
  "estado": "S2",
  "profile_completeness": 20,
  "updated_profile": { "...": "..." },
  "agent_message": "Gracias por contarme. Vamos a ver qué es lo que más te complica.",
  "pregunta": {
    "id": "S2_dificultad",
    "tipo": "opcion_multiple",
    "texto": "¿Qué es lo que más te complica ahora?",
    "ayuda": "Puedes elegir hasta 2.",
    "opciones": [
      { "codigo": "no_se_que_me_gusta", "etiqueta": "No sé qué me gusta", "descripcion": null, "requiere_carrera": false },
      { "codigo": "no_conozco_carreras", "etiqueta": "No conozco bien las carreras", "descripcion": null, "requiere_carrera": false },
      { "codigo": "familia_otra_cosa", "etiqueta": "Mi familia quiere otra cosa", "descripcion": null, "requiere_carrera": false },
      { "codigo": "dinero", "etiqueta": "No sé si me alcanza el dinero", "descripcion": null, "requiere_carrera": false }
    ],
    "min_selecciones": 1,
    "max_selecciones": 2,
    "permite_saltar": true,
    "permite_texto": false
  },
  "quick_replies": ["No sé qué me gusta", "No conozco bien las carreras", "Mi familia quiere otra cosa", "No sé si me alcanza el dinero"],
  "recommendations": [],
  "family_comparison_note": null,
  "aviso": null,
  "codigo_retorno": null
}
```

### Turno con recomendaciones (`ready`)

Igual que v0.1, con los campos nuevos (se muestra 1 de las ≥ 3 recomendaciones):

```json
{
  "session_id": "6f1c2a9e-3b7d-4c51-9a0e-2d8f4b6c1e73",
  "status": "ready",
  "estado": "S5",
  "profile_completeness": 100,
  "updated_profile": { "...": "..." },
  "agent_message": "Con tu facilidad para la lógica y tu meta de empezar rápido cuidando el presupuesto de S/ 800, estas 3 opciones oficiales encajan contigo:",
  "pregunta": null,
  "quick_replies": [],
  "recommendations": [
    {
      "career_id": "C27",
      "nombre": "Desarrollo de Software",
      "tipo": "Programa técnico",
      "area": "Tecnología",
      "duracion_anios": 3,
      "pension_min_soles": 0,
      "pension_max_soles": 900,
      "origen_dato": "oficial_manantial",
      "estado_economico": "publica_o_beca",
      "viabilidad_economica": "Viable en institución pública o beca (S/ 0); el rango privado llega a S/ 900, por encima de tu presupuesto de S/ 800.",
      "afinidades_detectadas": ["programar", "crear aplicaciones", "Matemática (AD)"],
      "por_que_encaja_estudiante": "Convierte tu interés por los videojuegos y la lógica en desarrollo real de software en 3 años.",
      "resumen_familia": {
        "inversion_estimada": "S/ 0 (público/beca) hasta S/ 900/mes referencial",
        "requisitos": "Secundaria completa; evaluación de ingreso",
        "salidas_laborales": ["Programación", "Soporte de aplicaciones", "Pruebas de software"],
        "alerta_o_consejo": "Permite inserción laboral temprana sin endeudamiento largo."
      }
    }
  ],
  "family_comparison_note": "Comparativa para revisar en familia: incluye opciones técnicas de 3 años y alternativas universitarias públicas.",
  "aviso": null,
  "codigo_retorno": null
}
```

En S5 y S6, la pregunta de retroalimentación (`feedback`) llega junto con las recomendaciones, con `status = ready`. Sus opciones traen `requiere_carrera: true`, salvo "Listo, sigamos".
