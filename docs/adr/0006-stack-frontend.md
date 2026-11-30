# ADR 0006 — Stack del frontend

- **Estado:** aceptada (29-11-2026); versiones pendientes de comprobar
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
