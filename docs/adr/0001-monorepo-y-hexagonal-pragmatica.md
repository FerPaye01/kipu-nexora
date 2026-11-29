# ADR 0001 · Monorepo y arquitectura hexagonal pragmática

- **Estado:** aceptada
- **Fecha:** 2026-11-28 (actualizada 2026-11-29)

## Contexto
KIPU LABS desarrolla NEXORA AI para HACK[CIS] UNI 2026. El equipo es pequeño, el tiempo es corto y backend y frontend deben avanzar coordinados.

## Decisión
1. **Un solo repositorio (monorepo)** llamado `kipu-nexora`, con las carpetas `backend/` y `frontend/`. No se usan submódulos de git.
2. `backend/` (Python + FastAPI) adopta una **arquitectura hexagonal pragmática** con `domain`, `application` y `adapters` (`inbound` / `outbound`).
3. Solo se crea un puerto cuando hay una dependencia externa real que puede cambiar: catálogo, proveedor de IA y privacidad.
4. `frontend/` se organiza por features.

## Consecuencias
- Un PR puede cambiar backend y frontend a la vez; hay un único historial.
- El dominio es testeable sin infraestructura y el proveedor de IA se puede cambiar sin tocar las reglas del negocio.
- Se evita el exceso de interfaces: si una abstracción no se justifica hoy, no se crea.
