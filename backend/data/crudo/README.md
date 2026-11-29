# Datos crudos (entrada del ETL)

Aquí van los archivos tal como se obtienen de la fuente (carga manual en la etapa 1). La API **no** lee esta carpeta.

- Un archivo por fuente y fecha: `AAAA-MM-DD_<fuente>.csv` (ejemplo: `2026-11-30_micarrera.csv`).
- No editar a mano después de guardarlo: las correcciones las hace el curador y quedan en su reporte.
- Sin datos personales.

El curador (script o MCP) valida, limpia y exporta a `../ingresos-demanda.csv`. Ver `docs/adr/0004-etl-datos-laborales-mcp.md`.
