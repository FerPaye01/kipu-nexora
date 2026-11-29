# backend · API de NEXORA AI

Orientador de IA que ayuda a jóvenes de 4.º y 5.º de secundaria a elegir qué estudiar. Expone la API REST que consume `frontend/`.

## Stack

| Pieza | Tecnología |
|---|---|
| Lenguaje / framework | Python + FastAPI |
| Proveedor de IA | **Configurable: Gemini u OpenRouter** (ver [ADR 0002](../docs/adr/0002-proveedor-de-ia.md)) |
| Catálogo | CSV validado, cargado en memoria |
| Sesiones | En memoria, anónimas (puerto listo para Postgres si hiciera falta) |

Regla del proyecto: **costo cero**. Solo herramientas gratuitas o con crédito educativo.

## Arquitectura: hexagonal pragmática

```
backend/
├── data/                      # manantial-carreras.csv, carreras-ampliadas.csv, manantial-perfiles.csv
├── src/
│   ├── domain/                # Núcleo puro, sin dependencias externas
│   │   ├── models.py          # Career, StudentProfile, Recommendation, FamilyBrief
│   │   ├── services.py        # Scoring híbrido, reglas de presupuesto y diversidad
│   │   └── ports.py           # CareerCatalogPort, OrienterAgentPort, PrivacyGuardPort
│   ├── application/           # Casos de uso
│   │   ├── evaluate_turn.py   # Sanitizar -> actualizar perfil -> preguntar o recomendar
│   │   └── load_preset_profile.py
│   └── adapters/
│       ├── inbound/           # api_fastapi.py (/turn, /profiles, /careers, /health)
│       └── outbound/          # csv_catalog, llm (gemini/openrouter), regex_privacy, memory_session
├── tests/                     # test_10_profiles.py sobre P01..P10
├── LICENSE
└── .env.example
```

### Reglas
- `domain` no importa nada externo (ni FastAPI, ni SDKs de IA, ni acceso a archivos).
- `application` depende solo de `domain`.
- `adapters` dependen de `application`/`domain`, nunca al revés.
- Solo hay puerto donde hay dependencia real que puede cambiar: proveedor de IA, catálogo y privacidad.

## Reglas de dominio que no se negocian
- **Orienta, no decide:** siempre devuelve **al menos 3 opciones comparables**, mezclando técnica (3 años) y universitaria (5+) cuando haya restricción de tiempo o presupuesto.
- **Viabilidad económica:** una opción es viable si `pension_min <= presupuesto_mensual_soles`. Si `pension_min == 0` y `pension_max > presupuesto`, se explica que encaja vía institución pública o beca.
- **Cero alucinaciones:** costos, requisitos y duración salen del catálogo, nunca del modelo de IA. El modelo solo redacta la explicación.
- **Privacidad:** prohibido pedir o guardar datos reales de menores. Las sesiones son anónimas y los datos se enmascaran antes de llegar al modelo.
- **Auditabilidad:** cada carrera lleva `origen_dato`: `oficial_manantial` o `ampliado_kipu`.

## Contrato de API
Congelado en [`docs/api-contract.md`](../docs/api-contract.md): `GET /api/v1/profiles` y `POST /api/v1/orientation/turn`.

## Cómo correr
Pendiente: se completa cuando exista el primer código (`pip install`, `uvicorn`, `pytest`). Copia `.env.example` a `.env` y completa la clave del proveedor elegido.
