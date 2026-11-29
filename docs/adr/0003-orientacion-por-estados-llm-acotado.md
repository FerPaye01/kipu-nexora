# ADR 0003 · Orientación por estados y LLM acotado

- **Estado:** propuesta
- **Fecha:** 2026-11-29

## Contexto
Mi Carrera (MTPE) ya ofrece un asistente con IA, así que usar un LLM no nos diferencia. Además, el sponsor exige cero alucinaciones, al menos 3 opciones comparables y privacidad estricta de menores.

## Decisión
1. El flujo es una **máquina de estados** determinista (ver `docs/logica-orientacion.md`): entrada, clasificación de indecisión, captura, pesos, recomendación, retroalimentación, familia y cierre.
2. El LLM tiene **dos funciones acotadas**: extraer del texto libre etiquetas de un **vocabulario controlado**, y **reformular** preguntas y explicaciones en lenguaje claro. No decide qué carreras se recomiendan ni inventa datos duros.
3. Qué preguntar y qué recomendar lo decide código determinista y testeable.
4. Toda salida del modelo se valida contra un esquema; si falla, se usa el texto base.
5. Los casos de riesgo interrumpen el flujo y derivan a ayuda; no se tratan.

## Consecuencias
- Las pruebas de flujo se hacen de punta a punta con un adaptador de IA falso.
- Cambiar de proveedor (ADR 0002) no altera las reglas de negocio.
- El rendimiento de la demo no depende de la creatividad del modelo.
- Requiere mantener el vocabulario controlado y el glosario de lenguaje claro.
