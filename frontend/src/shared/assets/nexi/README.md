# Assets de NEXI (provisionales)

Coloca aquí los archivos `.webp` con estos nombres exactos: `bienvenida`, `conversacion`, `analisis`, `descubrimiento`, `celebracion`, `acompanamiento` (256×256), `hero` (1024×1024) y `hero-mobile` (640×640). El manifiesto (`nexi-assets.ts`) los detecta automáticamente; si falta alguno, `NexiAvatar` muestra el icono Lucide.

- Vite añade hash al nombre, pero **no comprime** imágenes: entregarlas ya optimizadas (WebP con pérdida y transparencia, calidad ~85).
- Originales sin pérdida (1254 px): fuera del repositorio, en `../nexi-originales/` junto a la carpeta del repo.
- Origen y estado de las ilustraciones: ver `public/licenses/nexi-ilustraciones.md`.
