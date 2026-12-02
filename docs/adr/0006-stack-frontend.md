# ADR 0006 — Stack del frontend

- **Estado:** aceptada (29-11-2026); versiones concretadas en fase 00.3
- **Fecha:** 2026-11-29
- **Responsable:** equipo frontend e integración

## Contexto
NEXORA-AI requiere una interfaz en español para estudiantes y familias, mobile first y accesible, con herramientas gratuitas o créditos educativos. ADR 0001 establece monorepo y organización por features; ADR 0003 reserva las decisiones del flujo al backend.

## Decisión
Adoptar React, TypeScript estricto, Vite, Tailwind CSS, HeroUI, React Bits, Motion, Lucide React y Recharts.

- HeroUI: componentes principales; Tailwind CSS: estilos y tokens.
- React Bits y Motion: interacciones diferenciadoras, respetando accesibilidad y movimiento reducido.
- Lucide React: iconos; Recharts: perfil con datos disponibles y trazables.
- Conservar features y UI dirigida por backend; generar tipos desde OpenAPI.
- Comprobar versiones y compatibilidad antes de instalar. Esta decisión no fija versiones ni acredita instalación.

## Por qué
El stack aprobado permite compartir componentes y concentrar el trabajo en orientación, explicabilidad y utilidad familiar. Separar componentes principales, interacciones y gráficos facilita repartir responsabilidades.

## Consecuencias
- **A favor:** base compartida de componentes, tipado y herramientas para las vistas previstas.
- **En contra:** comprobar compatibilidad y tamaño del bundle; evitar duplicar interacciones entre React Bits y Motion y verificar accesibilidad.
- Contrato v0.2 pendiente de revisión frontend, especialmente `swipe`; falta exportar OpenAPI para generar tipos.
- No cambia decisiones de backend, contrato API ni Zero-PII; secretos solo en backend.
- FODA, juegos y becas dependen de datos y soporte confirmado del backend.

## Referencias
- [ADR 0001](0001-monorepo-y-hexagonal-pragmatica.md)
- [ADR 0003](0003-orientacion-por-estados-llm-acotado.md)
- [Especificación maestra](../spec-master.md)
- [Plan frontend](../plan-frontend.md)
- [Contrato API](../api-contract.md)

## Concreción de la fase 00.3 · 29-11-2026

Se comprueban los requisitos oficiales y metadatos npm antes de instalar: React/DOM 19.3.1, TypeScript 5.9.3, Vite 8.4.0, plugin React 6.3.0, Tailwind/plugin Vite 4.3.5, HeroUI React/estilos 3.2.8, Motion 14.14.0 y Lucide React 1.84.0. ESLint 10.16.0 y typescript-eslint 8.74.0: se mantiene TypeScript 5.9.3 porque el rango del analizador excluye TypeScript 7. Node local 22.23.2 satisface los requisitos.

HeroUI 3 usa React 19 y Tailwind 4; estilos importados después de Tailwind, sin provider. Dependencias directas fijadas y resolución reproducible mediante lockfile. React Bits tendrá incorporación selectiva previa revisión de licencia, peers y accesibilidad; Recharts se instalará en fase 05. No se revoca su aprobación ni se cambia la arquitectura o el contrato. Detalles y fuentes en [README frontend](../../frontend/README.md).
