# ADR 0002 · Proveedor de IA

- **Estado:** propuesta (decisión pendiente)
- **Fecha:** 2026-11-29

## Contexto
El proyecto exige **costo cero**. Claude (Anthropic) es el proveedor sugerido por el sponsor, pero no tiene capa gratuita. El responsable del backend prefiere **Gemini** (capa gratuita de Google AI Studio) u **OpenRouter** (modelos gratuitos).

## Decisión
- El backend define el puerto `OrienterAgentPort` en `domain/ports.py`.
- Cada proveedor es un adaptador intercambiable en `adapters/outbound/`.
- El proveedor activo se elige con la variable `LLM_PROVIDER` (`gemini` | `openrouter`), sin tocar el dominio ni los casos de uso.
- Opción preferida por ahora: **Gemini**. OpenRouter queda como alternativa. Si se consigue crédito educativo, un adaptador de Claude se puede añadir con el mismo puerto.

## Consecuencias
- Cambiar de proveedor no obliga a reescribir reglas de negocio.
- La salida del modelo debe ser JSON estructurado y validado. Los datos duros (costos, duración, requisitos) salen siempre del catálogo, no del modelo.
- Hay que verificar límites de cuota y latencia del plan gratuito antes de la demo.
