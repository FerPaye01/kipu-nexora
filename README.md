# NEXORA AI · por KIPU LABS

> **Tu futuro no se adivina. Se explora.**

NEXORA AI es una plataforma de orientación vocacional para escolares del Perú. En lugar de un test frío, el estudiante conversa con **NEXI** (un pequeño explorador robótico), juega misiones, desliza situaciones profesionales reales y descubre carreras, institutos, universidades y becas que encajan con su perfil **y con su presupuesto**.

Proyecto desarrollado por **KIPU LABS** para **HACK[CIS] UNI 2026 – The Agentic Era**.

> Estado: **prototipo**. Los datos institucionales son de demostración. No se usan datos personales reales.

---

## Qué hace

| Tramo | Módulo | Descripción |
|---|---|---|
| 1. Conversa | Orientador (NEXI GUIDE) | Chat que explora gustos, cursos y preocupaciones |
| 2. Explora | Swipe | Situaciones profesionales sin nombre de carrera, para decidir sin prejuicios |
| 3. Juega | Juegos | Code Quest, City Lab y Mission X; se gana XP por participar y reflexionar |
| 4. Decide con datos | Carreras, becas, simulador | Carreras explicadas, instituciones, costos y becas; separa afinidad de presupuesto |

Además: FODA personal, pasaporte vocacional, "Mi futuro" (plan), Ciudad U y **modo familia**.

### Principios de producto
- **Privacidad primero:** se puede usar sin cuenta; no se pide DNI, dirección ni contacto de menores.
- **IA que se explica:** tres agentes colaboran, muestran sus razones y marcan los datos no verificados.
- **Orientación, no diagnóstico:** no es una evaluación psicológica validada ni elige por el estudiante.

---

## Estructura del repo (monorepo)

```
kipu-nexora/
├── rest/    # API (backend). Arquitectura hexagonal pragmática
├── web/     # Aplicación frontend, organizada por features
└── docs/    # Decisiones de arquitectura (ADR) y documentación
```

- `rest/` = API del backend.
- `web/` = aplicación frontend.

Cada carpeta tiene su propio README con detalles. Es **un solo repositorio de git** (no submódulos): un PR puede tocar API y web a la vez.

---

## Arquitectura

`rest/` sigue una **arquitectura hexagonal pragmática** (puertos y adaptadores, sin ceremonia de más):

```
domain/          reglas puras del negocio (perfil, afinidad, carrera, beca, XP, FODA)
application/     casos de uso + puertos
infrastructure/  adaptadores (LLM, base de datos, catálogo, etc.)
interfaces/      entrada al sistema (HTTP)
```

Reglas del equipo:
1. `domain` no importa nada de frameworks, base de datos ni SDKs de IA.
2. Solo se crea un **puerto** donde hay una dependencia externa real que puede cambiar (proveedor de LLM, catálogo de instituciones/becas, persistencia de perfiles).
3. Si una abstracción no se justifica hoy, no se crea.

Detalle y justificación en [`docs/adr/0001-monorepo-y-hexagonal-pragmatica.md`](docs/adr/0001-monorepo-y-hexagonal-pragmatica.md).

---

## Stack

**Por definir.** Se registrará en un ADR cuando el equipo lo decida.

| Parte | Tecnología |
|---|---|
| `rest/` | por definir |
| `web/` | por definir |
| IA / agentes | por definir |
| Base de datos | por definir |

---

## Cómo correrlo

Pendiente hasta definir el stack. Cada carpeta documentará sus comandos (`install`, `dev`, `test`) en su propio README.

---

## Flujo de trabajo del equipo

- Rama principal: `main` (protegida, solo mediante PR).
- Ramas de trabajo: `feat/<tema>`, `fix/<tema>`, `docs/<tema>`.
- Commits en formato [Conventional Commits](https://www.conventionalcommits.org/): `feat(rest): ...`, `fix(web): ...`. El alcance indica la carpeta (`rest`, `web`, `docs`).
- Todo cambio entra por Pull Request con al menos una revisión.

---

## Equipo

**KIPU LABS** — _integrantes por completar_.

| Nombre | Rol | GitHub |
|---|---|---|
| | | |
