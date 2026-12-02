# NEXORA AI · por KIPU LABS

> **Tu futuro no se adivina. Se explora.**

NEXORA AI es un orientador de IA que ayuda a jóvenes de 4.º y 5.º de secundaria (15–17 años) y a sus familias a elegir qué estudiar. En lugar de un test frío, el estudiante conversa con **NEXI**, y el sistema le presenta **al menos 3 opciones comparables** (universitarias o técnicas) explicando **por qué** encajan: requisitos, duración, costo referencial y salidas laborales.

Proyecto de **KIPU LABS** para **HACK[CIS] UNI 2026 – The Agentic Era** · Track Educación · Sponsor Manantial.

> Estado: **prototipo**. Sesiones 100 % anónimas, sin datos reales de menores.

---

## Qué hace
- **Orientador conversacional:** extrae el perfil del estudiante y pregunta lo que falta antes de recomendar.
- **Emparejador sobre catálogo oficial:** costos, requisitos y duración salen siempre del catálogo de datos, nunca del modelo de IA.
- **Modo Familia:** resumen para padres con inversión mensual, opción pública o beca, duración y empleabilidad.
- **Modo demo:** carga en un clic los 10 perfiles ficticios oficiales (`P01`–`P10`).

### Principios
- **Orienta, nunca decide.**
- **Cero alucinaciones:** fuente única de verdad estructurada y trazable.
- **Privacidad estricta:** no se piden ni almacenan nombre, DNI, teléfono, correo ni colegio real.
- **Costo cero** e interfaz **100 % en español**.

---

## Estructura del repo (monorepo)

```
kipu-nexora/
├── backend/    # API (Python + FastAPI), arquitectura hexagonal pragmática
├── frontend/   # Aplicación web, organizada por features
├── docs/       # ADR (decisiones) y contrato de API
└── LICENSE     # MIT
```

- [`backend/README.md`](backend/README.md): arquitectura, reglas de dominio y cómo correr.
- [`frontend/README.md`](frontend/README.md): vistas y estructura.
- [`docs/notas-de-decision.md`](docs/notas-de-decision.md): resumen corto de lo acordado (leer primero).
- [`docs/logica-orientacion.md`](docs/logica-orientacion.md): diseño del flujo y de la lógica de orientación (borrador v0.1).
- [`docs/cruce-evidencia-diseno.md`](docs/cruce-evidencia-diseno.md): qué evidencia respalda cada parte del diseño.
- [`docs/plan-backend.md`](docs/plan-backend.md): plan para construir el backend por fases.
- [`docs/api-contract.md`](docs/api-contract.md): contrato de API entre frontend y backend.
- [`docs/adr/`](docs/adr/): decisiones de arquitectura.

Documentación compartida: [instrucciones operativas](AGENTS.md), [especificación maestra](docs/spec-master.md), [plan frontend](docs/plan-frontend.md) y [progreso frontend](docs/frontend-progress.md).

Es **un solo repositorio de git** (no submódulos): un PR puede tocar backend y frontend a la vez.

---

## Arquitectura (backend)

**Hexagonal pragmática** (puertos y adaptadores, sin ceremonia de más):

```
domain/        reglas puras: modelos, scoring, presupuesto, diversidad, puertos
application/   casos de uso
adapters/      inbound (FastAPI) · outbound (catálogo CSV, proveedor de IA, privacidad, sesiones)
```

Tres roles internos de IA: **ProfilerAgent** (conversa y completa el perfil), **CatalogMatcherService** (determinista, consulta el catálogo) y **ExplainerAgent** (redacta el "por qué" y la ficha para padres sin alterar datos duros).

---

## Stack

| Parte | Tecnología |
|---|---|
| Backend | Python + FastAPI |
| Proveedor de IA | Configurable: **Gemini** u **OpenRouter** ([ADR 0002](docs/adr/0002-proveedor-de-ia.md)) |
| Catálogo | CSV validado en memoria |
| Frontend | React, TypeScript, Vite, Tailwind CSS, HeroUI, React Bits, Motion, Lucide React y Recharts; versiones pendientes de comprobar ([ADR 0006](docs/adr/0006-stack-frontend.md)) |

---

## Ramas

| Rama | Responsable | Contenido |
|---|---|---|
| `main` | todos | código estable, desplegable, con `LICENSE` |
| `feat/agent-core` | Oscar | arquitectura hexagonal, dominio, matching, IA + privacidad, despliegue |
| `feat/fullstack-integration` | Miguel | conexión API, sesión anónima, perfiles de prueba, comparador |
| `feat/ui-ux-family` | Johan y Jhosselyn | interfaz en español, vista Estudiante vs. Modo Familia, video y láminas |

Commits en formato [Conventional Commits](https://www.conventionalcommits.org/); el alcance indica la carpeta: `feat(backend): ...`, `fix(frontend): ...`.

---

## Reglas del hackathon
- Repositorio público con licencia **MIT**; solo cuentan commits dentro de las 100 horas oficiales (sáb 28 nov 00:00 – mié 2 dic 04:00, hora Lima).
- Entregables antes del mié 2 dic, 04:00 a. m.: enlace al repo funcional, video demo de máximo 1 minuto y PDF de máximo 7 láminas.

---

## Equipo

| Nombre | Rol |
|---|---|
| Johan Paredes | Producto, arquitectura de datos y frontend UI |
| Oscar Paye | Arquitecto IA y backend |
| Miguel Alarcón | Full-stack e integración |
| Jhosselyn Enríquez | Diseño UX/UI, sostenibilidad y pitch |

## Licencia
[MIT](LICENSE) © 2026 Kipu Labs
