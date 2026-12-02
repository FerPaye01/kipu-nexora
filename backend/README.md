# backend · API de NEXORA AI

Orientador vocacional para estudiantes de 4.º y 5.º de secundaria. Guía al estudiante por el flujo S0–S8 y termina con **al menos 3 carreras comparables**, cada una con su porqué. Expone la API REST que consume `frontend/`.

> Cómo se construyó, por fases: [`docs/plan-backend.md`](../docs/plan-backend.md). Decisiones tomadas al implementar que no están en el plan: [`docs/propuestas-implementadas.md`](../docs/propuestas-implementadas.md).

## Cómo correr

| | Windows | Mac o Linux |
|---|---|---|
| Levantar la API | `scripts\iniciar-backend.bat` | `scripts/iniciar-backend.sh` |
| Correr las pruebas | `scripts\probar-backend.bat` | `.venv/bin/python -m pytest -q` (desde `backend/`) |

El script de inicio crea `.venv`, instala `requirements.txt`, copia `.env.example` a `.env` si falta y levanta el servidor. Luego abre **http://localhost:8000/docs**.

Requisito: Python 3.12 (en Windows, marcar "Add python.exe to PATH" al instalarlo).

### Probar la demo (P01–P10)
1. `GET /api/v1/profiles` devuelve los 10 perfiles ficticios.
2. En `POST /api/v1/orientation/turn`, manda uno como `current_profile` (sin `id` ni `ciudad`). La respuesta trae `status: "ready"` y 3 recomendaciones.
3. Para el flujo completo, manda `{}` y responde cada `pregunta` con sus códigos.

## Stack

| Pieza | Tecnología |
|---|---|
| Lenguaje y framework | Python 3.12 + FastAPI + Pydantic v2 (`requirements.txt`, versiones fijas) |
| IA | Configurable: `reglas` (sin IA externa), Gemini u OpenRouter ([ADR 0002](../docs/adr/0002-proveedor-de-ia.md)). Solo extrae etiquetas y reformula preguntas ([ADR 0003](../docs/adr/0003-orientacion-por-estados-llm-acotado.md)); si falla, responden las reglas. Sin LangGraph ([ADR 0005](../docs/adr/0005-sin-langgraph-en-v1.md)) |
| Datos | CSV oficiales y YAML en `data/`, cargados en memoria y validados al arrancar |
| Sesiones | Anónimas, en memoria (se pierden al reiniciar) o en Supabase (opcional) |
| Pruebas y estilo | `pytest` y `ruff` (`requirements-dev.txt`) |

Regla del proyecto: **costo cero**.

## Estructura (hexagonal pragmática, [ADR 0001](../docs/adr/0001-monorepo-y-hexagonal-pragmatica.md))

```text
backend/
├── data/                       # catálogo, perfiles, banco, sinónimos, riesgo (ver data/README.md)
├── scripts/
│   ├── iniciar-backend.bat|.sh # venv + dependencias + .env + servidor
│   ├── probar-backend.bat      # pytest
│   ├── validar_banco.py        # valida el banco contra el catálogo
│   ├── exportar_openapi.py     # escribe docs/openapi.json y docs/ejemplos/ para el frontend
│   ├── reporte_agregado.py     # reporte del registro anónimo (celdas ≥ 5 sesiones)
│   └── supabase-esquema.sql    # tablas de Supabase (opcional)
├── src/
│   ├── main.py                 # create_app(): arma los adaptadores según la config
│   ├── config.py               # variables de .env (pydantic-settings)
│   ├── domain/                 # reglas puras: sin FastAPI, sin red, sin archivos
│   │   ├── modelos.py          # Carrera, Perfil, Sesion, Banco, EventoAnonimo…
│   │   ├── economia.py · capacidad.py · gustos.py · viabilidad.py · pesos.py
│   │   ├── motor.py            # puntaje y selección de las 3 opciones
│   │   ├── explicaciones.py    # porqués y textos (plantillas, sin IA)
│   │   ├── flujo.py            # máquina de estados S0–S8
│   │   ├── retroalimentacion.py · familia.py · demo.py
│   │   ├── riesgo.py · privacidad.py · codigos.py
│   │   └── puertos.py          # catálogo, IA, sesiones y eventos
│   ├── application/
│   │   ├── servicio_orientacion.py  # turno, retomar y perfiles
│   │   └── errores.py
│   └── adapters/
│       ├── inbound/http/       # esquemas (contrato), rutas, mapeo, errores, límites
│       └── outbound/           # catálogo CSV, banco YAML, sesiones y eventos (memoria/JSONL o Supabase), IA
├── tests/                      # pytest, siempre con LLM_PROVIDER=reglas (sin red)
└── var/                        # registro anónimo de eventos (no se sube)
```

## Configuración (`.env`)

`.env.example` trae todas las variables con valores seguros. Lo más común:

| Variable | Para qué |
|---|---|
| `LLM_PROVIDER` | `reglas` (por defecto, sin internet), `gemini` u `openrouter` |
| `GEMINI_API_KEY` + `GEMINI_MODEL` | Obligatorias con `gemini` |
| `OPENROUTER_API_KEY` + `OPENROUTER_MODEL` | Obligatorias con `openrouter` |
| `IA_TIMEOUT_SEGUNDOS`, `IA_REFORMULAR` | Tiempo máximo por llamada y si se reformulan las preguntas |
| `SESION_TTL_MINUTOS`, `CODIGO_RETORNO_DIAS` | Vencimiento de sesiones y códigos de retorno |
| `LIMITE_*_POR_MINUTO` | Límites de turnos, sesiones nuevas y retomas |
| `FRONTEND_ORIGIN` | Orígenes permitidos por CORS (separados por coma) |

Si falta una clave o un modelo del proveedor elegido, o si un archivo de `data/` tiene errores, **la app no arranca** y el mensaje dice qué falla. Las claves viven solo en `.env`, que no se sube al repo.

## Supabase (opcional) y reporte agregado

Por defecto las sesiones viven en memoria y se pierden al reiniciar. Para que el **código de retorno sobreviva a un reinicio** (por ejemplo, si el backend se publica en un servicio gratuito):

1. En Supabase, SQL Editor: ejecutar `scripts/supabase-esquema.sql` (tablas `sesiones` y `eventos`, con RLS y sin políticas).
2. En `.env`: `SESIONES_BACKEND=supabase`, `SUPABASE_URL` y `SUPABASE_SECRET_KEY` (la clave secreta; nunca en el frontend).

Con Supabase, las sesiones **y** los eventos anónimos van allá; sin Supabase, los eventos van a `var/eventos.jsonl`. Se usa la API REST de Supabase con `httpx`, sin dependencias extra.

Reporte agregado (qué preguntas se saltan, qué se elige y dónde abandonan). Toda celda con menos de 5 sesiones se muestra `<5`:

```bash
python scripts/reporte_agregado.py                # desde var/eventos.jsonl
python scripts/reporte_agregado.py --supabase     # desde la tabla eventos
python scripts/reporte_agregado.py -o reporte.md  # a un archivo
```

## Despliegue en Render (producción)

El backend está publicado en **https://kipu-nexora.onrender.com** (documentación en `/docs`, API en `/api/v1`). El frontend se publica en Vercel.

| Campo en Render | Valor |
|---|---|
| Tipo | Web Service, plan gratuito |
| Rama | `feat/agent-core` (pasa a `main` después del pull request) |
| Root Directory | `backend` |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `uvicorn main:app --app-dir src --host 0.0.0.0 --port $PORT --no-access-log` |
| Health Check Path | `/api/v1/health` |

Variables de entorno (las claves, en el panel de Render; nunca en el repo):

```dotenv
PYTHON_VERSION=3.12
LLM_PROVIDER=gemini
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-3.1-flash-lite
IA_REFORMULAR=false
SESIONES_BACKEND=supabase
SUPABASE_URL=https://<proyecto>.supabase.co
SUPABASE_SECRET_KEY=...
FRONTEND_ORIGIN=https://<dominio-vercel>,http://localhost:5173
```

En Vercel, el frontend solo necesita `VITE_API_BASE_URL=https://kipu-nexora.onrender.com/api/v1`.

- **Cada push a la rama** se despliega solo. Si falta una variable o un dato tiene errores, el servicio no arranca y el log dice qué falta.
- **Arranque en frío:** el plan gratuito duerme el servicio cuando no se usa y la primera petición tarda unos 50 s. Antes de una demo, abrir `/api/v1/health` unos minutos antes.
- **Sesiones:** con Supabase sobreviven a los reinicios de Render; en memoria se perderían.
- **CORS:** si el navegador bloquea las peticiones, falta el dominio de Vercel en `FRONTEND_ORIGIN`.

## Contrato de API

v0.2 en [`docs/api-contract.md`](../docs/api-contract.md): `GET /health`, `GET /profiles`, `POST /orientation/turn` y `POST /orientation/resume`. La fuente de verdad son los modelos Pydantic (`adapters/inbound/http/esquemas.py`) y `/openapi.json`.

El frontend genera sus tipos sin levantar el servidor:

```bash
# desde backend/, con el entorno activo
python scripts/exportar_openapi.py          # escribe ../docs/openapi.json y ../docs/ejemplos/
# desde frontend/
npx openapi-typescript ../docs/openapi.json -o src/shared/api/tipos.ts
```

`docs/ejemplos/` trae 7 respuestas reales del backend para usar como fixtures: pregunta, recomendaciones, aviso de riesgo, código de retorno, familia, cierre y error 409.

Si cambias un esquema, vuelve a exportar: `test_docs_openapi_json_esta_al_dia` falla si `docs/openapi.json` quedó viejo, y `test_ejemplos_compartidos_validan_contra_el_contrato`, si un ejemplo ya no calza.

## Reglas de dominio que no se negocian

- **Orienta, no decide:** siempre al menos 3 opciones comparables, cada una con su porqué. Mezcla técnica y universitaria cuando hay restricción de tiempo o dinero.
- **Dinero en 3 estados:** privada alcanzable, pública o beca, y sin ruta pública ([`logica-orientacion.md` §3.3](../docs/logica-orientacion.md)).
- **Cero alucinaciones:** costos, requisitos y duración salen del catálogo. La IA no toca opciones, recomendaciones ni porqués.
- **Auditabilidad:** cada carrera lleva `origen_dato`.

## Privacidad (Zero-PII): revisión de la Fase 5

| Qué | Cómo se cumple |
|---|---|
| Sesiones anónimas | Id aleatorio (UUID v4); no se piden nombres, DNI, colegio ni contacto |
| El texto libre no se guarda | `message` se enmascara (DNI, celulares y correos) antes de la IA y se descarta después de extraer etiquetas. No va a la sesión, a los eventos ni a los logs |
| Modelos guardados sin texto libre | `test_zero_pii.py` revisa cada campo de texto de `Sesion`, `Perfil` y `EventoAnonimo`: todos son códigos, ids o plantillas. Un campo nuevo sin revisar hace fallar la prueba |
| Registro anónimo | `var/eventos.jsonl`: solo códigos, estado, ruta y latencia; nada del protocolo de riesgo |
| Sin IP | Uvicorn corre con `--no-access-log`; los límites guardan la IP solo en memoria durante 1 minuto |
| Errores | Nunca devuelven trazas ni el valor enviado; un error inesperado responde 500 con un mensaje genérico |
| Claves | Solo en `.env`; el frontend nunca las recibe |

## Pruebas

| Archivo | Qué verifica |
|---|---|
| `test_reglas.py` | Fórmulas por tabla, motor con P01–P10, textos y máscara |
| `test_catalogo.py` · `test_banco.py` | Carga y validación de arranque de los datos |
| `test_recorridos.py` | Las 5 rutas llegan a S8; reglas, S6, riesgo y familia (dominio) |
| `test_flujos.py` | Los 5 flujos de punta a punta por la API |
| `test_rubrica_perfiles.py` | La rúbrica pública con los 10 perfiles |
| `test_contrato.py` | Rutas, errores (404, 409, 413, 422, 429), CORS y registro |
| `test_riesgo.py` · `test_ia.py` | Protocolo de riesgo, respaldo de la IA sin red y guardas |
| `test_zero_pii.py` | Revisión Zero-PII y `docs/openapi.json` al día |
| `test_supabase.py` · `test_reporte.py` | El código de retorno sobrevive a un reinicio (Supabase falso, sin red) y el reporte oculta celdas con menos de 5 sesiones |
