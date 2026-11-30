# frontend · NEXORA AI

Aplicación que usan los estudiantes y las familias. Consume la API de `backend/`.

> El diseño y la creatividad de la interfaz los lleva el equipo de UI/UX (ver ramas en el README raíz). Esta carpeta define la estructura y el contrato con el backend.

## Qué consume
Contrato de API v0.2 aceptado por backend y pendiente de revisión frontend, especialmente `swipe`, en [`docs/api-contract.md`](../docs/api-contract.md).

## Vistas principales
- **Estudiante:** conversa con NEXI y explora sus 3+ opciones en lenguaje claro.
- **Modo Familia:** comparación de inversión mensual, duración, requisitos y salidas laborales sobre la misma sesión anónima.
- **Demo:** selector de los 10 perfiles ficticios (`P01`–`P10`).

## Organización por features
```
src/
├── features/
│   ├── chat-nexi/
│   ├── swipe/
│   ├── juegos/
│   ├── foda/
│   ├── carreras/
│   ├── becas/
│   └── familia/
└── shared/        # UI común, hooks, cliente de la API
```

## Stack
React, TypeScript, Vite, Tailwind CSS, HeroUI, React Bits, Motion, Lucide React y Recharts. HeroUI para componentes principales; React Bits y Motion para interacciones diferenciadoras; Recharts para visualizar el perfil. Versiones pendientes de comprobar. Véase [ADR 0006](../docs/adr/0006-stack-frontend.md).

## Variables de entorno
Todo lo que empiece con `VITE_` queda en el bundle y es público. **Nunca** poner aquí claves de IA: esas viven solo en `backend/`.

## Documentación compartida
- [Especificación maestra](../docs/spec-master.md), [plan frontend](../docs/plan-frontend.md) y [progreso](../docs/frontend-progress.md).
- [Instrucciones operativas](../AGENTS.md) para Codex y Claude Code.
- Falta exportar `docs/openapi.json` para generar tipos; no definirlos manualmente.
