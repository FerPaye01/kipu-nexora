# Especificación maestra · NEXORA-AI

## Contexto y propósito
NEXORA-AI, equipo KIPU LABS, HACK[CIS] UNI 2026 – The Agentic Era. Track Educación, sponsor Manantial.

Orientación vocacional para estudiantes peruanos de 15–17 años y sus familias. Identificar intereses y fortalezas; presentar al menos tres caminos comparables con requisitos, duración, costo referencial, salidas laborales y explicación personalizada. Orientar, nunca decidir.

## Restricciones y prioridades
- Herramientas gratuitas o créditos educativos; interfaz en español.
- Zero-PII: únicamente perfiles ficticios o sesiones anónimas de prueba. Conservar las reglas de [CLAUDE.md](../CLAUDE.md).
- Catálogo oficial de 40 carreras como fuente de verdad. No inventar datos; declarar información faltante y conservar procedencia.
- Prioridades del sponsor: calidad de datos, explicabilidad, utilidad familiar y viabilidad económica.
- Preservar las decisiones arquitectónicas existentes.

## Equipo
| Integrante | Responsabilidad |
|---|---|
| Johan Paredes | Estrategia, negocio, pitch y frontend |
| Oscar Paye | Backend, datos, IA y cloud |
| Miguel Alarcón | Full-stack e integración |
| Jhosselyn Enríquez | UX/UI, frontend, investigación y presentación |

## Calendario y entregables
- Build: 28/11/2026 00:00–02/12/2026 04:00, hora de Lima. Solo cuentan commits dentro de esa ventana.
- Repositorio público MIT; demo máximo 1 minuto y PDF público máximo 7 láminas.
- Final 05/12/2026: mínimo dos integrantes presentes, pitch 4 minutos + 2 de preguntas.

## Evaluación
| Clasificación | Puntos |
|---|---:|
| Prototipo | 25 |
| Problema | 20 |
| Agentes IA | 20 |
| Viabilidad | 20 |
| Presentación | 15 |

Desempates: prototipo y viabilidad.

| Final | Peso |
|---|---:|
| Impacto | 50 % |
| Viabilidad | 20 % |
| Creatividad | 20 % |
| Agentes IA | 5 % |
| Pitch | 5 % |

## Especificaciones relacionadas
[Plan frontend](plan-frontend.md), [progreso](frontend-progress.md), [ADR 0006](adr/0006-stack-frontend.md), [plan backend](plan-backend.md) y [contrato API](api-contract.md).

El contrato v0.2 requiere revisión frontend, especialmente `swipe`; falta exportar OpenAPI. No modificar el contrato unilateralmente.

Contexto estratégico suministrado por el equipo para la fase 00.2, sin verificación externa de las bases del evento.
