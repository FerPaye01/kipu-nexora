# Arquitectura de Base de Datos — KIPU Labs / NEXORA AI (Supabase / PostgreSQL)

## Decisiones de Diseño (ADN Manantial)
* **Privacidad por Diseño (Zero-PII):** No se almacenan nombres reales, correos, colegios, DNI ni direcciones IP de menores de edad. Cada sesión opera mediante un UUID y un `codigo_retorno` anónimo de 6 caracteres.
* **Blindaje Row Level Security (RLS):** Las tablas transaccionales (`sesiones` y `eventos`) tienen RLS activado sin políticas públicas; únicamente el backend FastAPI accede desde servidor usando `SUPABASE_SECRET_KEY` (`service_role`).
* **Catálogo Oficial y Autocompletado Demo:** La tabla `carreras` resguarda las 40 opciones oficiales del documento Manantial (`C01`–`C40`), mientras que `perfiles_ficticios` (`P01`–`P10`) permite al frontend pre-rellenar controles en tiempo real durante la evaluación sin preprogramar respuestas.

## Despliegue en Supabase
1. Crear un proyecto nuevo en Supabase (PostgreSQL 15+).
2. Ejecutar el contenido de `database/schema.sql` en el **SQL Editor**.
3. Configurar en `backend/.env` (nunca en el repositorio):
   - `SESIONES_BACKEND=supabase`
   - `SUPABASE_URL=<tu_url_de_proyecto>`
   - `SUPABASE_SECRET_KEY=<tu_secret_key>`
