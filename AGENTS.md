# Instrucciones compartidas para Codex y Claude Code

- Aplicar SDD: especificar, planificar, implementar, verificar y documentar.
- Verificar rama y estado Git antes de editar; integración usa `feat/fullstack-integration`.
- Leer solo archivos y secciones relevantes; evitar lecturas redundantes e informes extensos.

## Referencias según la tarea
- Contexto, objetivos y entregables: `docs/spec-master.md`.
- Frontend: `docs/plan-frontend.md`, `docs/frontend-progress.md` y ADR 0006.
- Integración: `docs/api-contract.md`; Pydantic y OpenAPI son la fuente contractual.
- Backend: `docs/plan-backend.md`; consultar lógica de orientación solo si corresponde.
- Decisiones: `docs/adr/` y `docs/notas-de-decision.md`, únicamente las pertinentes.
- Privacidad, dominio e identidad Git: conservar las reglas de `CLAUDE.md`.

## Implementación y verificación
- No alterar decisiones arquitectónicas ni contrato API unilateralmente.
- Usar TypeScript estricto, arquitectura por features, mobile first y accesibilidad.
- Backend-driven UI: renderizar preguntas del backend; generar tipos desde OpenAPI, no a mano.
- Secretos exclusivamente en backend; `VITE_*` es público.
- Usar perfiles ficticios o sesiones anónimas de prueba; respetar Zero-PII.
- No inventar datos ni resultados de pruebas.
- Ejecutar pruebas focalizadas por cambio y validación global al cerrar fases.
- Actualizar `docs/frontend-progress.md` al completar cada bloque: avances, validaciones, bloqueos y siguiente tarea.
- No realizar commit, push ni merge sin autorización explícita.
- Respetar el alcance: documentar no autoriza implementación o instalación.
