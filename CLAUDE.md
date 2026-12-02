# Contexto para sesiones de IA (Claude Code, chat u otro asistente)

**NEXORA AI** (Kipu Labs, HACK[CIS] UNI 2026, track Educación): orientador vocacional para estudiantes peruanos de 4.º y 5.º de secundaria (15–17 años) y sus familias. "Orienta, no decide": siempre ≥ 3 opciones comparables, cada una con su porqué.

## Leer primero
- `docs/plan-backend.md`: **para construir el backend**, por fases y con criterios de "listo".
- `docs/notas-de-decision.md`: resumen corto de lo acordado.
- `docs/propuestas-implementadas.md`: decisiones tomadas al implementar que no están en el plan.
- `backend/data/banco-preguntas.yaml`: banco de preguntas v1 y planes de ruta.
- `docs/logica-orientacion.md`: flujo (estados S0–S8), banco de preguntas, protocolo de riesgo.
- `docs/cruce-evidencia-diseno.md`: qué evidencia respalda cada parte.
- `docs/adr/`: 0001 monorepo y hexagonal · 0002 proveedor de IA · 0003 LLM acotado · 0004 ETL con MCP · 0005 sin LangGraph en v1.
- `docs/api-contract.md`: contrato frontend ↔ backend (v0.2, compatible con v0.1). La fuente de verdad son los modelos Pydantic y `/openapi.json`.

## Reglas que no se rompen
- **Zero-PII:** sesiones anónimas. No guardar texto libre, nombres, DNI, teléfono, correo, colegio ni IP.
- **Secretos:** nunca en el repo; solo `.env.example` sin valores reales. Las variables `VITE_*` son públicas; las claves de IA viven solo en el backend.
- **LLM acotado:** extrae tags y reformula; el código decide qué preguntar y qué recomendar (ADR 0003).
- **Sin datos inventados:** cada dato lleva `origen_dato`. Si no hay dato, se dice.
- **CSV de Manantial:** UTF-8 con BOM; leer con `utf-8-sig`.
- **Idioma:** español en dominio, documentación e interfaz.
- **Evidencia:** no decir "validado" de nuestro flujo; usar "a validar con un piloto".

## Git
- Cada persona hace commits con su propia identidad de git.
- Sin líneas `Co-Authored-By` ni otra atribución a Claude en commits o PR (pedido del dueño del repo).
- Ramas: `main`, `feat/agent-core`, `feat/fullstack-integration`, `feat/ui-ux-family`.

## Referencias compartidas SDD
- Consultar `AGENTS.md` para operación compartida de Codex y Claude Code y selección de documentos según la tarea.
- `docs/spec-master.md`: contexto estratégico, equipo y entregables.
- `docs/plan-frontend.md` y `docs/adr/0006-stack-frontend.md`: roadmap, arquitectura y stack aprobado.
- `docs/frontend-progress.md`: fase actual, avances, validaciones y bloqueos; actualizar al completar cada bloque.
- Leer únicamente las referencias relevantes; estas referencias complementan las instrucciones existentes.
