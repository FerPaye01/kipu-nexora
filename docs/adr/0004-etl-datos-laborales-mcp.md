# ADR 0004 — ETL de ingresos y demanda laboral con MCP en dos etapas

- **Estado:** propuesta
- **Fecha:** 2026-11-29
- **Responsable:** Oscar Paye (backend)

## Contexto

- El catálogo oficial de Manantial no trae ingresos ni demanda laboral.
- No encontramos una API abierta del MTPE con ingresos por carrera. Mi Carrera y Ponte en Carrera muestran sueldos en su web.
- Existen servidores MCP de datos abiertos del Perú (PNDA-MCP, mcp-peru) que buscan datasets en datosabiertos.gob.pe, pero no entregan ingresos por carrera listos para usar.
- Queremos que una IA ayude a detectar datos mal formados, sin que un error de la IA llegue a un estudiante.

## Decisión

Seguimos el patrón **ETL** (extraer → transformar → cargar). El trabajo lo hace código normal; MCP es la puerta para que una IA use ese código.

```mermaid
flowchart LR
    P[Página oficial] -->|etapa 2| X[MCP extractor<br/>con internet]
    X --> C[(backend/data/crudo/)]
    M[Carga manual] -->|etapa 1| C
    C --> K[MCP curador<br/>sin internet]
    K -->|persona aprueba| A[(ingresos-demanda.csv)]
    A --> API[API NEXORA<br/>solo lee]
```

### 1. Núcleo en Python, sin IA (`backend/pipeline/`)

| Archivo | Hace |
|---|---|
| `esquema.py` | Columnas, tipos y rangos permitidos |
| `limpiar.py` | Normalización determinista: espacios, tildes, números, montos |
| `validar.py` | Reglas → lista de problemas con severidad (`error` / `advertencia`) |
| `mapear.py` | Empareja el nombre de carrera de la fuente con el `id` del catálogo (coincidencia aproximada; la IA revisa los dudosos) |
| `exportar.py` | Escribe el CSV aprobado y un reporte (filas, problemas, hash, fuente, fecha) |

### 2. Dos entradas sobre el mismo núcleo

- `cli.py`: script. Lo usan el `.bat` y las pruebas. Funciona sin IA.
- `mcp_curador.py`: servidor MCP local (stdio) que expone el núcleo como herramientas.

### 3. Etapa 1 — MCP curador (hackathon, sin internet)

| Herramienta | Qué devuelve |
|---|---|
| `listar_crudos()` | Archivos en `data/crudo/` |
| `perfilar(archivo)` | Filas, vacíos, rangos, duplicados |
| `validar(archivo)` | Problemas por fila y regla |
| `proponer_mapeo(archivo)` | Carrera de la fuente → `id` del catálogo, con puntaje |
| `vista_previa(archivo)` | Cómo quedaría limpio, sin escribir nada |
| `exportar_aprobado(archivo, aprobado_por)` | Escribe el CSV final. Falla si hay errores o falta `aprobado_por` |

### 4. Etapa 2 — MCP extractor (si da tiempo; si no, futuro)

- `descargar_fuente(url)` guarda en `data/crudo/` con fecha y URL. **No escribe el CSV final.**
- Antes de descargar de una página web: revisar términos de uso y `robots.txt`; preferir descargas oficiales o datosabiertos.gob.pe (probar PNDA-MCP para buscar datasets del MTPE).

### 5. En ejecución

La API solo lee `backend/data/ingresos-demanda.csv` ya aprobado. No llama a MCP ni a la IA para estos datos.

## Por qué dos servidores y no uno

- Es el uso normal de MCP: una aplicación (host) se conecta a varios servidores, cada uno con una tarea, y los servidores no ven a los otros.
- Seguridad: el curador no necesita internet y el extractor no puede escribir el CSV final. Si uno falla, el otro sigue.

## Esquema de `ingresos-demanda.csv`

UTF-8. La API lo lee con `utf-8-sig`, como el catálogo.

| Columna | Tipo | Regla |
|---|---|---|
| `carrera_id` | texto | Existe en `manantial-carreras.csv` (`C01`…) |
| `carrera_nombre_fuente` | texto | Como aparece en la fuente |
| `ingreso_mensual_promedio_soles` | entero | > 0; advertencia fuera de un rango configurable |
| `ingreso_mensual_min_soles` | entero, opcional | ≤ promedio |
| `ingreso_mensual_max_soles` | entero, opcional | ≥ promedio |
| `demanda_nivel` | texto | `alta`, `media`, `baja` o `sin_dato` |
| `anio_dato` | entero | Entre 2015 y el año actual |
| `fuente` | texto | Obligatorio |
| `url_fuente` | texto | Obligatorio si existe |
| `fecha_extraccion` | fecha | `AAAA-MM-DD` |
| `origen_dato` | texto | `oficial_mtpe` o `ampliado_kipu` |
| `notas` | texto | Opcional |

## Reglas

1. La validación con reglas fijas va primero y es la que decide.
2. La IA explica y propone; una persona aprueba.
3. Nada inventado: si no hay dato, `sin_dato`.
4. Cada fila lleva fuente y fecha.

## Consecuencias

- **A favor:** sin lógica duplicada; la demo funciona aunque falle el cliente MCP (se usa `cli.py`); un error de la IA no llega al estudiante sin revisión humana.
- **En contra:** dependencia extra (`mcp`) solo para el pipeline; la etapa 2 depende de que la fuente permita descargar.

## Cómo se prueba

- Núcleo sin IA: un CSV con errores conocidos → `validar` los encuentra; un CSV correcto → `exportar` produce el archivo esperado.
- MCP Inspector para probar las herramientas sin IA.
- Cliente para usarlo con IA: cualquiera compatible con MCP (Claude Desktop, VS Code, Cursor, Gemini CLI).

## Futuro (versión profesional)

Servicio custodiado: base de datos con versiones de cada dataset, tareas programadas y auditoría, en lugar de archivos CSV.
