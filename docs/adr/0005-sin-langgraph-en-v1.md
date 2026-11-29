# ADR 0005 — Sin LangGraph en v1: estados propios y salida estructurada

- **Estado:** aceptada (29-11-2026)
- **Fecha:** 2026-11-29
- **Responsable:** Oscar Paye (backend)

## Contexto

- ADR 0003: el código decide qué preguntar y qué recomendar. El LLM solo (a) extrae tags a un vocabulario controlado y (b) reformula textos.
- Se propuso usar LangGraph para la generación de texto.
- LangGraph es un framework de bajo nivel para orquestar agentes de larga duración con estado: ejecución durable, streaming, intervención humana y memoria.

## Decisión

En v1 **no** usamos LangGraph:

1. El flujo S0–S8 es una máquina de estados en Python puro, dentro del dominio.
2. El texto lo genera el modelo, no LangGraph. El adaptador de IA (`OrienterAgentPort`) llama al proveedor directamente y pide salida estructurada con un esquema Pydantic.
3. Gemini y OpenRouter aceptan JSON Schema, así que el mismo esquema sirve con los dos proveedores (ADR 0002).
4. La salida se valida con Pydantic. Si falla o tarda, se usa el texto base del banco de preguntas.

## Por qué

- Nuestro flujo es determinista: no hay un LLM que decida pasos ni que use herramientas en bucle, que es donde LangGraph aporta más.
- Lo que LangGraph resolvería aquí (pausar y retomar) ya lo cubren la sesión anónima y el código de retorno.
- Menos dependencias y menos capas que depurar en 2,5 días; nadie del equipo conoce LangGraph todavía.
- Pruebas más simples: un adaptador de IA falso basta para probar el flujo completo.
- Anthropic, en "Building effective agents", recomienda empezar con llamadas directas a la API y sumar frameworks solo cuando hagan falta.

## Cuándo reconsiderar

- Un modo de chat libre donde el modelo decida usar herramientas (consultar el catálogo, comparar carreras, buscar becas).
- Sesiones largas con pausas e intervención humana a escala, o varios agentes.

En ese caso, LangGraph viviría dentro del adaptador que implementa el puerto, sin tocar el dominio (arquitectura hexagonal).

## Consecuencias

- **A favor:** flujo predecible y auditable; la demo no depende de que la IA responda; cambiar de proveedor no obliga a reescribir.
- **En contra:** si después queremos un agente libre con herramientas, habrá que escribir esa orquestación o adoptar un framework.

## Referencias

- LangGraph, documentación: https://docs.langchain.com/oss/python/langgraph/overview
- Gemini API, salidas estructuradas: https://ai.google.dev/gemini-api/docs/structured-output
- OpenRouter, salidas estructuradas: https://openrouter.ai/docs/guides/features/structured-outputs
- Anthropic, "Building effective agents": https://www.anthropic.com/research/building-effective-agents
