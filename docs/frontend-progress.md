# Progreso frontend · NEXORA-AI

## Estado actual
- Fecha: 29/11/2026, hora de Lima.
- Fases 00 y 01 completadas (fase 01: cierre técnico 01.4, con pendientes registrados). Fase 02 (Landing Page) completada en 02.3. Siguiente: fase 03, Onboarding.
- Antes de 00.3: rama `feat/fullstack-integration` verificada y directorio limpio. Upstream `origin/main`, un commit por delante ya existente; no se cambió Git.
- Catálogo temporal del Design System en `frontend/`; sin Landing Page ni solicitudes al backend.

## Historial
- 00.1: auditoría inicial del repositorio.
- 00.2: instrucciones compartidas, especificación estratégica, plan, roadmap y ADR 0006; revisión documental completada.
- 00.3: inicialización manual sin scaffolding destructivo; conservados README y todas las features con sus `.gitkeep`.
- Configurados React, TypeScript estricto, Vite, alias `@/`, Tailwind, HeroUI, Motion, Lucide, ESLint y scripts dev/typecheck/build/lint/preview.
- Pantalla en español con botón HeroUI, estilos Tailwind, animación Motion que respeta movimiento reducido e iconos Lucide. Estado local y anuncio accesible; sin persistencia.
- `.env.example` sin secretos; URL pública prevista, todavía sin cliente API.
- React Bits: incorporación selectiva por componente, previa revisión de fuente, licencia, dependencias y accesibilidad. Recharts diferido hasta fase 05.

## Versiones y decisiones
Node 22.23.2, npm 11.17.0; React/DOM 19.3.1, TypeScript 5.9.3, Vite 8.4.0, plugin React 6.3.0, Tailwind/plugin Vite 4.3.5, HeroUI React/estilos 3.2.8, Motion 14.14.0, Lucide 1.84.0, ESLint 10.16.0 y typescript-eslint 8.74.0.

Consultados requisitos oficiales, `engines`, peers y peers opcionales antes de instalar. TypeScript 7 queda fuera del rango del analizador ESLint; 5.9.3 es compatible. HeroUI 3 requiere React 19 y Tailwind 4 y no utiliza provider. Versiones directas exactas y lockfile versionable; detalles en [README frontend](../frontend/README.md) y [ADR 0006](adr/0006-stack-frontend.md).

## Validaciones reales de 00.3
- `npm install --strict-peer-deps`: correcto; 225 paquetes añadidos, 232 auditados, cero vulnerabilidades reportadas. Sin `--force` ni `--legacy-peer-deps`.
- `npm run build`: correcto, incluye comprobación estricta de aplicación y configuración con `tsc`; Vite generó el build.
- `npm run lint`: correcto, cero advertencias.
- `npm ls --all --json`: salida 0; árbol resuelto sin dependencias inválidas. `npm ls --depth=0` confirmó versiones directas.
- `npm run dev`: inició en http://127.0.0.1:5173; HTTP 200 en HTML y módulo App, documento en español y entrada React presentes.
- `git check-ignore`: node_modules, dist, .env y .env.local excluidos; .env.example no excluido.
- `git diff --check`: sin errores; aviso de normalización LF a CRLF en documentación existente.
- `git status -sb`: solo frontend y documentación técnica de esta fase.
- Build inicial: CSS 473.03 kB (43.48 kB gzip), JS 446.32 kB (146.71 kB gzip). Revisar coste de estilos globales HeroUI durante fase 01.
- Revisión automática de aprobación rechazó iniciar Edge headless por política de ejecución. No se verificaron renderizado, clic, teclado ni movimiento reducido en navegador; no se atribuyen resultados a estas comprobaciones.

## Cierre 00.4 · 29/11/2026
- Rama confirmada: `feat/fullstack-integration`. Se revisaron los cambios pendientes de 00.3; alcance limitado a frontend y su documentación técnica, sin cambios en backend o contrato API.
- Versiones directas confirmadas contra package-lock.json v3 y árbol instalado. Lockfile con URLs del registro npm sin credenciales y hashes de integridad presentes; no se modificaron dependencias ni lockfile.
- Exclusiones comprobadas: node_modules, dist, .env, .env.local y caché TypeScript ignorados; .env.example y package-lock.json versionables.
- Revisión de código, configuración, ejemplo de entorno y búsqueda de patrones de secretos en los 17 archivos modificados/nuevos: sin hallazgos. El ejemplo contiene únicamente una URL pública local.

### Pruebas automatizadas ejecutadas
- `npm run lint`: salida 0, sin advertencias.
- `npm run typecheck`: salida 0.
- `npm run build`: salida 0, incluye segunda comprobación de tipos; tamaños iguales a 00.3.
- `npm ls --all --json`: salida 0, resolución válida.
- `git diff --check`: sin errores; se mantienen avisos de normalización LF a CRLF.

### Validación visual manual
Confirmada por el usuario en la solicitud de cierre 00.4. Esta evidencia manual es independiente de las pruebas automatizadas anteriores. No se ejecutó automatización de navegador ni se atribuyen a esta confirmación pruebas específicas de clic, teclado o movimiento reducido no detalladas por el usuario. La limitación de Edge registrada en 00.3 se conserva como antecedente.

Fase 00 completada sin bloqueos para su cierre. Contrato v0.2 y exportación OpenAPI siguen pendientes para integración. Fase 01 (Design System, tokens, componentes y accesibilidad) queda como siguiente tarea, pendiente de autorización. En 00.4 solo se actualizó este registro; sin dependencias nuevas, funcionalidades, commit, push ni merge.
## Fundamentos 01.2 · 29/11/2026
- Rama `feat/fullstack-integration` y directorio limpio verificados antes de iniciar (dos commits locales ya existentes).
- Especificación en [design-system.md](design-system.md): identidad Human-Centered Premium, paleta exacta claro/oscuro, tipografía, espaciado, radios, sombras y movimiento. NEXI ilustrado pendiente de assets.
- Tokens semánticos Tailwind 4 y HeroUI 3 según documentación y CSS instalados. Primary violeta corresponde al accent de HeroUI; el durazno usa brand-accent. Añadidos foreground, hover y borde fuerte con contraste.
- Claro predeterminado; selector nativo etiquetado y persistencia no personal `nexora-theme`. Inicialización previa al renderizado y tolerancia a localStorage bloqueado.
- Catálogo temporal de colores, tipografía, botones, estados y superficies. Sin Landing Page ni funcionalidades vocacionales.
- Fuentes locales Inter y Plus Jakarta Sans: paquetes Fontsource Variable 5.3.0, WOFF2 latinos, font-display swap y licencias OFL 1.1 incluidas. npm install estricto: dos paquetes añadidos, cero vulnerabilidades reportadas.
- Accesibilidad: etiquetas, estado anunciado, foco visible, enlace de salto, controles de 44 px, estados con texto y prefers-reduced-motion.

### Validación automatizada de 01.2
- `node scripts/check-contrast.mjs`: 40 pares AA correctos. Mínimos texto 4,59:1 claro y 6,20:1 oscuro; bordes de controles/foco ≥3:1. Comprobación de tokens declarados, no auditoría integral WCAG.
- Inicialización de tema en Node VM: cinco casos correctos (sin preferencia, claro, oscuro, valor desconocido, almacenamiento bloqueado).
- `npm run lint`, `npm run typecheck`, `npm run build`: correctos. El primer build detectó imports latin.css inexistentes en Fontsource 5.3.0; corregidos con @font-face y rutas WOFF2 reales antes del build final.
- `npm ls --all --json`: salida 0.
- `git diff --check`: sin errores; avisos de normalización LF/CRLF.
- Build: CSS 478,24 kB (45,09 kB gzip), JS 314,61 kB (102,86 kB gzip), fuentes 27,34 + 48,25 kB.
- Revisión manual del catálogo nuevo pendiente (ambos temas, móvil, teclado, persistencia y movimiento reducido). No se hereda la confirmación visual del usuario de 00.4 ni se afirma una prueba de navegador.


## Componentes 01.3 · 29/11/2026
- Rama correcta y directorio limpio antes de editar; tres commits locales preexistentes.
- HeroUI directo para botones, tarjetas, campos, checkbox, radios y progreso; sin wrappers redundantes.
- Añadidos ConversationBubble, OptionCard, ContentState y NexiAvatar en shared/ui; catálogo ampliado en shared/catalog.
- NEXI: dirección humanoide andina con aprobación individual, consenso de KIPU LABS pendiente; seis estados y visual reemplazable. Solo iconos placeholder, sin assets definitivos.
- Motion para aparición y selección, con preferencia de movimiento reducido. React Bits no incorporado por no aportar valor adicional concreto.
- Estados carga/vacío/error y reintento local, controles etiquetados, foco visible, objetivos táctiles de 44 px y disposición responsiva.
- Dependencias solo de pruebas: Vitest 5.1.2, jsdom 31.0.1, Testing Library React 16.3.3, user-event 14.6.13, axe-core 4.14.1. Requisitos y peers consultados; instalación estricta, cero vulnerabilidades reportadas.

### Resultados 01.3
- `npm test`: 7/7 correctos (interacción de teclado, etiquetas/invalid, disabled, reintento, progreso, visual intercambiable y axe estructural en claro/oscuro).
- `npm run lint`, `npm run typecheck`, `npm run build`, `git diff --check`: correctos.
- `node scripts/check-contrast.mjs`: 40 pares correctos. Axe no comprueba contraste en jsdom; no se atribuye validación visual a estos tests.
- Build: JS 518,83 kB / 167,79 kB gzip; CSS 481,14 kB / 45,59 kB gzip. Advertencia real por chunk >500 kB; revisar carga diferida en futuras pantallas, no se elevó el umbral.
- Sin Landing Page, lógica vocacional, integración API, datos reales, cambios de backend/contrato, commit, push o merge.
- Pendientes: consenso y assets NEXI, revisión real de ambos temas en móvil, teclado/lector y movimiento reducido. Fase 01 permanece en curso.

## Integración de assets NEXI · 29/11/2026
- Manifiesto `shared/assets/nexi/nexi-assets.ts` (seis estados + `hero`), detección por glob sin importar archivos inexistentes; ningún asset ni relleno incorporado.
- `NexiAvatar`: prioridad visual > imagen > icono, fallback ante error de carga, dimensiones fijas, leyenda "Identidad provisional".
- Registro de origen IA provisional en `public/licenses/nexi-ilustraciones.md`; licencias por completar.
- `npm test` 10/10 (3 nuevas: manifiesto, prioridades, fallback); lint, typecheck, build y `git diff --check` correctos (avisos LF/CRLF). Persiste la advertencia de chunk >500 kB.
- Pendientes: entrega de ilustraciones, consenso KIPU LABS y revisión visual. Fase 01 sigue en curso. Sin commit, push ni merge.

## Cierre técnico 01.4 · 29/11/2026
- Alcance verificado: cambios sin commit limitados a la integración de NEXI (manifiesto, `NexiAvatar`, prueba, registro de origen, README) y documentación. Sin dependencias nuevas ni funcionalidades añadidas.
- `npm test` 10/10, lint, typecheck, build y `git diff --check` correctos (solo avisos LF/CRLF). Build: JS 519,40 kB / 168,00 kB gzip (aviso de chunk >500 kB), CSS 481,21 kB / 45,61 kB gzip.
- Revisión visual previa de ambos temas: la confirmada por el usuario en 00.4. No cubre el catálogo ni los componentes de 01.3, y en 01.4 no se hizo revisión en navegador.
- Los siete assets de NEXI ya fueron generados; otro integrante los convertirá a WebP. Su incorporación no bloquea.
- Fase 01 cerrada técnicamente, con los pendientes listados abajo.

## Landing Page 02.1 · 29/11/2026
- Rama correcta, árbol limpio tras el commit `b3c0422`.
- `features/landing`: Hero a pantalla completa con degradado lavanda/violeta/melocotón (tokens `--nx-hero-*` claro/oscuro), header transparente con navegación por anclas y `ThemeSelector compact`, composición 50/50, NEXI (`hero.webp`) sin tarjeta con fallback decorativo, burbuja de bienvenida y patrón andino SVG de baja opacidad.
- Secciones: Cómo funciona (Conócete, Explora, Proyecta), Bento de beneficios, Modo Familia (marcado "En desarrollo"), Privacidad y autonomía (incluye "por validarse con un piloto"), CTA final y footer KIPU LABS. Sin estadísticas.
- CTA "Empezar a explorar": deshabilitado y explicado mientras no exista onboarding (`onStart` opcional). Sin enlaces muertos.
- Motion: entrada escalonada, flotación de NEXI y revelado al hacer scroll; todo se desactiva con movimiento reducido.
- Catálogo movido a `shared/catalog/CatalogPage.tsx`, solo en desarrollo (`#catalogo`, carga diferida); excluido del build de producción.
- React Bits evaluado y no incorporado: Motion y CSS cubren los efectos sin dependencias nuevas.

### Resultados 02.1
- `npm test` 16/16 (6 nuevas de Landing: estructura, anclas, CTA, NEXI/fallback, axe en ambos temas). Axe no evalúa contraste en jsdom.
- `node scripts/check-contrast.mjs`: 52 pares correctos (12 nuevos: texto y primario sobre las paradas del degradado). No evalúa textos con opacidad ni el brillo radial.
- Lint, typecheck, build y `git diff --check` correctos. Build: JS 465,54 kB / 152,37 kB gzip (desaparece el aviso de chunk >500 kB al excluir el catálogo), CSS 490,90 kB / 47,31 kB gzip.
- No se hizo revisión en navegador real (temas, móvil, teclado, lector, movimiento). Sin backend, contrato, commit, push ni merge.

## Integración visual de NEXI 02.2 · 29/11/2026
- Los siete WebP están verificados: los nombres coinciden con el manifiesto y son WebP sin pérdida (VP8L), de 1254×1254 px, con transparencia real (esquinas con alfa 0, personaje con margen) y entre 722 y 881 KiB cada uno. Los PNG que se versionaron en `b3c0422` aparecen eliminados en el árbol por la conversión del integrante.
- El manifiesto detecta los siete archivos. `HeroNexi` pasa a un formato cuadrado (hasta 36 rem), sin tarjeta y con `fetchPriority="high"`. La burbuja va sobre la imagen en móvil y abajo a la izquierda en escritorio, sin tapar el rostro. `NexiAvatar` carga sus imágenes con `loading="lazy"`.
- Se conservan los fallbacks, la imagen decorativa, ambos temas y el movimiento reducido.
- `npm test` 19/19 (3 de integración con los archivos reales: manifiesto, seis expresiones en el catálogo y hero en la Landing). Lint, typecheck, build, `git diff --check` y los 52 pares de contraste, correctos.
- Pesos del build: el JS ocupa 466,06 kB (152,56 kB gzip). Las imágenes son 5,59 MB en total y se emiten las siete; la Landing solo descarga `hero.webp` (742,67 kB) y el catálogo, las seis restantes.
- Pendientes: optimizar las imágenes (WebP con pérdida y tamaños responsivos; `hero.webp` pesa demasiado para un recurso LCP), completar el registro de origen y revisar en navegador.

## Optimización de NEXI 02.2.1 · 29/11/2026
- Copia de los originales sin pérdida en `../nexi-originales/`, fuera del repositorio, antes de sobrescribirlos.
- Herramienta: Pillow 12.2.0, ya disponible; sin instalaciones nuevas. Reescalado Lanczos con alfa premultiplicado y WebP con pérdida (calidad 85, `method=6`, `alpha_quality=100`). La calidad 85 ya cumplía los objetivos, así que no se redujo.
- Verificación: WebP VP8X con alfa, esquinas transparentes y revisión visual sobre fondo oscuro sin halos ni artefactos visibles.

| Archivo | Antes (sin pérdida, 1254 px) | Después (con pérdida q85) | Dimensiones |
|---|---|---|---|
| hero.webp | 742,7 kB | 103,7 kB | 1024×1024 |
| hero-mobile.webp (nuevo) | — | 52,1 kB | 640×640 |
| bienvenida.webp | 902,0 kB | 18,1 kB | 256×256 |
| conversacion.webp | 774,8 kB | 15,6 kB | 256×256 |
| analisis.webp | 739,2 kB | 15,3 kB | 256×256 |
| descubrimiento.webp | 833,4 kB | 19,2 kB | 256×256 |
| celebracion.webp | 800,8 kB | 18,4 kB | 256×256 |
| acompanamiento.webp | 793,7 kB | 17,5 kB | 256×256 |
| **Total** | **5.586,6 kB** | **259,9 kB** | |

- `conversacion` y `analisis` quedan apenas por encima del mínimo de 15 kB; no se subió la calidad porque no hacía falta.
- Hero: `<img srcset>` con 640w y 1024w, `sizes` según el ancho del contenedor, `fetchPriority="high"` y fallback ante error o ausencia. El manifiesto añade `heroMobile` y mantiene los seis nombres de expresión.
- `npm test` 19/19, lint, typecheck, build y `git diff --check` correctos. JS 466,31 kB (152,68 kB gzip). La Landing descarga una sola variante del hero (52,1 kB o 103,7 kB).

## Cierre 02.3 · 29/11/2026
- Alcance verificado: los cambios sin commit corresponden a la Landing (02.1), la integración y optimización de NEXI (02.2 y 02.2.1) y la documentación. Las eliminaciones de los PNG vienen de la conversión a WebP.
- Ocho WebP verificados: hero 1024 px (103,7 kB), hero-mobile 640 px (52,1 kB) y seis expresiones de 256 px (15,3–19,2 kB), todos RGBA. Respaldo de los siete originales en `../nexi-originales/`.

### Pruebas automatizadas
- `npm test` 19/19, lint, typecheck, build y `git diff --check` correctos.

### Validación visual manual
- El usuario confirmó su conformidad con la revisión visual de la Landing Page en la solicitud de cierre 02.3. Es una evidencia manual, independiente de las pruebas automatizadas. No se detallaron dispositivos, temas, navegadores ni pruebas de teclado o lector de pantalla, así que no se le atribuyen verificaciones específicas.

Fase 02 completada. Sin funcionalidades ni dependencias nuevas, commit, push ni merge.

## Bloqueos y pendientes
- Contrato v0.2 aceptado por backend; revisión frontend pendiente, especialmente `swipe`.
- Falta exportar `docs/openapi.json` para generar tipos. No bloquea el esqueleto, sí la integración tipada.
- FODA, juegos y becas sujetos a datos y soporte confirmado del backend.
- Coordinar el sistema visual con UI/UX.
- Pendientes de fase 01 (no bloquean la fase 02):
  - Incorporar los siete WebP de NEXI y completar su registro de origen.
  - Consenso de KIPU LABS sobre la identidad de NEXI.
  - Revisión de los componentes en navegador real (ambos temas, móvil, teclado, lector de pantalla y movimiento reducido).
  - Optimización posterior del bundle (CSS de HeroUI ~490 kB; el aviso de chunk JS se resolvió en 02.1).
- Heredados de fase 02: conectar el CTA «Empezar a explorar» al onboarding (fase 03) y completar el registro de origen de las ilustraciones de NEXI (herramienta y términos).

## Siguiente tarea
Fase 03 — Onboarding, previa autorización; habilitará el CTA de la Landing. Siguen pendientes el consenso grupal de NEXI (KIPU LABS), la exportación de `docs/openapi.json` y la revisión frontend del contrato v0.2. Sin commit, push ni merge.
