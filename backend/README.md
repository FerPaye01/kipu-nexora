# backend · API de NEXORA AI

Orientador de IA que ayuda a jóvenes de 4.º y 5.º de secundaria a elegir qué estudiar. Expone la API REST que consume `frontend/`.

> **Para construirlo:** sigue [`docs/plan-backend.md`](../docs/plan-backend.md) por fases. Ahí están la estructura de carpetas, los módulos, las pruebas y los criterios de "listo".

## Stack

| Pieza | Tecnología |
|---|---|
| Lenguaje y framework | Python 3.12 + FastAPI + Pydantic v2 |
| IA | Configurable: reglas (sin IA externa), Gemini u OpenRouter ([ADR 0002](../docs/adr/0002-proveedor-de-ia.md)). Solo extrae y reformula ([ADR 0003](../docs/adr/0003-orientacion-por-estados-llm-acotado.md)). Sin LangGraph ([ADR 0005](../docs/adr/0005-sin-langgraph-en-v1.md)) |
| Catálogo y preguntas | CSV oficiales y `data/banco-preguntas.yaml`, cargados en memoria y validados al arrancar |
| Sesiones | Anónimas, en memoria; Supabase opcional |

Regla del proyecto: **costo cero**. Solo herramientas gratuitas o con crédito educativo.

## Arquitectura: hexagonal pragmática

- `src/domain`: reglas puras (motor, flujo, riesgo, privacidad). No importa FastAPI, SDKs de IA ni acceso a archivos.
- `src/application`: casos de uso (turno, retomar, perfiles). Depende solo del dominio.
- `src/adapters`: HTTP de entrada; catálogo, banco, sesiones, eventos e IA de salida.
- Solo hay puerto donde hay una dependencia real que puede cambiar: catálogo, IA, sesiones y registro de eventos.

Árbol completo en [`plan-backend.md` §3](../docs/plan-backend.md#3-estructura-de-carpetas).

## Reglas de dominio que no se negocian

- **Orienta, no decide:** siempre **al menos 3 opciones comparables**, cada una con su porqué. Mezcla técnica y universitaria cuando hay restricción de tiempo o dinero.
- **Dinero en 3 estados:** privada alcanzable, pública o beca, y sin ruta pública, con la regla de [`logica-orientacion.md` §3.3](../docs/logica-orientacion.md).
- **Cero alucinaciones:** costos, requisitos y duración salen del catálogo. La IA no toca opciones, recomendaciones ni porqués.
- **Privacidad:** sesiones anónimas. El texto libre se enmascara antes de la IA y no se guarda.
- **Auditabilidad:** cada dato lleva `origen_dato`.

## Contrato de API

v0.2 en [`docs/api-contract.md`](../docs/api-contract.md): `GET /health`, `GET /profiles`, `POST /orientation/turn` y `POST /orientation/resume`. La fuente de verdad son los modelos Pydantic y `/openapi.json`.

## Cómo correr

Cuando exista el código (Fase 0 del plan):

- Windows: `scripts\iniciar-backend.bat`
- Mac o Linux: `scripts/iniciar-backend.sh`

Luego abre http://localhost:8000/docs. Pruebas: `scripts\probar-backend.bat`.
