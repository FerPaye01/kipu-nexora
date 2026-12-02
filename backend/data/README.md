# Datos oficiales

Fuente base del sistema. El catálogo se carga en memoria al iniciar; ni el modelo de IA ni el frontend los modifican.

| Archivo | Contenido |
|---|---|
| `manantial-carreras.csv` | 40 carreras oficiales (26 universitarias y 14 técnicas) |
| `manantial-perfiles.csv` | 10 perfiles ficticios `P01`–`P10` para demo y pruebas |
| `banco-preguntas.yaml` | 31 preguntas del flujo S0–S8 (incluida `S3_reto`, de los NEXI Challenges), planes de ruta y avisos. Se valida contra el catálogo al arrancar |
| `sinonimos-gustos.yaml` | Palabras comunes → etiquetas del catálogo (48). Respaldo del extractor cuando la IA falla. Se valida contra el vocabulario al arrancar |
| `riesgo-palabras.yaml` | Frases de riesgo explícito y ambiguo (plan §4.5). **Lista inicial a revisar por el equipo** |
| `ingresos-demanda.csv` | Pendiente. Lo genera el ETL tras aprobación humana ([ADR 0004](../../docs/adr/0004-etl-datos-laborales-mcp.md)) |
| `crudo/` | Entradas manuales del ETL. La API no lee esta carpeta |

## Columnas
- **Carreras:** `id, nombre, tipo, area, duracion_anios, pension_mensual_min_soles_ref, pension_mensual_max_soles_ref, requisitos, cursos_relacionados, intereses_afines, salidas_laborales`
- **Perfiles:** `id, edad, grado, ciudad, intereses, fortalezas, nota_<7 cursos MINEDU>, presupuesto_mensual_soles, preferencia, preocupacion`

Los campos con varios valores (`intereses`, `cursos_relacionados`, `intereses_afines`, `salidas_laborales`, `requisitos`) se separan con `;`.

## Notas para quien los lea
- Ambos archivos están en **UTF-8 con BOM**. Leerlos con codificación `utf-8-sig` (con `utf-8` simple, la primera columna aparece como `﻿id`).
- Los perfiles son **ficticios**; no hay datos reales de menores.
- `pension_mensual_min_soles_ref = 0` indica disponibilidad en institución pública o beca; no garantiza el ingreso.
- El catálogo **no incluye** ubicación, sedes, ingresos ni demanda laboral (ver `docs/logica-orientacion.md`, sección 8). Ingresos y demanda irán en `ingresos-demanda.csv`.
- Si se agregan carreras, deben llevar `origen_dato`: `oficial_manantial` o `ampliado_kipu`. Los datos laborales usan `oficial_mtpe` o `ampliado_kipu`.
