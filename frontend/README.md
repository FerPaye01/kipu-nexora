# frontend · NEXORA AI

Aplicación que usan los estudiantes y las familias. Consume la API de `backend/`.

> El diseño y la creatividad de la interfaz los lleva el equipo de UI/UX (ver ramas en el README raíz). Esta carpeta define la estructura y el contrato con el backend.

## Qué consume
Contrato de API congelado en [`docs/api-contract.md`](../docs/api-contract.md).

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
Por definir por el equipo de frontend.

## Variables de entorno
Todo lo que empiece con `VITE_` (si se usa Vite) queda en el bundle y es público. **Nunca** poner aquí claves de IA: esas viven solo en `backend/`.
