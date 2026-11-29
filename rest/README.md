# rest · API de NEXORA AI

Backend de NEXORA AI. Expone la API que consume `web/`.

## Arquitectura: hexagonal pragmática

```
src/
├── domain/          # Reglas puras: Perfil, Afinidad, Carrera, Beca, XP, FODA
├── application/     # Casos de uso y puertos (interfaces hacia lo externo)
├── infrastructure/  # Adaptadores: LLM/agentes, base de datos, catálogo
└── interfaces/
    └── http/        # Controladores / rutas REST
```

### Reglas
- `domain` no depende de nada externo (ni framework, ni BD, ni SDK de IA).
- `application` define los **puertos** y depende solo de `domain`.
- `infrastructure` e `interfaces` dependen de `application`, nunca al revés.
- Puertos previstos (solo donde hay dependencia real):
  - `LlmPort`: proveedor de modelo para los agentes (NEXI GUIDE y compañía).
  - `CatalogPort`: carreras, instituciones, costos y becas.
  - `ProfileRepository`: persistencia de perfiles y progreso (XP).

## Stack

Por definir.

## Cómo correr

Pendiente hasta definir el stack.
