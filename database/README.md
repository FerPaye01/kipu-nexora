# Arquitectura de Base de Datos — KIPU Labs (Supabase / PostgreSQL)

## Decisiones de Diseño (ADN Manantial)
* **Privacidad por Diseño (Zero-PII):** No se almacenan nombres, correos, colegios ni DNI de menores de edad. Las tablas `sesiones` y `eventos` tienen Row Level Security (RLS) activado sin políticas públicas; únicamente el backend FastAPI accede usando `SUPABASE_SECRET_KEY`.
* **Catálogo Oficial Trazable:** La tabla `carreras` contiene estrictamente las 40 opciones oficiales del documento Manantial (`C01`–`C40`), enriquecidas con rangos de costo claros (`etiqueta_costo`) e índices de exigencia (`0–20`).
* **Soporte de Evaluación en Vivo:** La tabla `perfiles_ficticios` (`P01`–`P10`) permite al frontend autocompletar controles en tiempo real durante la demo sin preprogramar respuestas.
