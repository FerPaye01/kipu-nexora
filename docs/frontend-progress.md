# Progreso frontend · NEXORA-AI

## Estado actual
- Fecha: 02/12/2026, hora de Lima.
- Actualización 04.4: diagnóstico 04.4.1 completado; 04.4.2 (tipos) y 04.4.3 (adaptadores puros) implementados sin activar producción. 04.4 continúa abierta; siguiente bloque 04.4.4 requiere autorización. El historial inferior conserva la situación de cada cierre anterior.
- Fases 00 y 01 completadas (fase 01: cierre técnico 01.4, con pendientes registrados). Fase 02 (Landing Page) completada en 02.3. Fase 03 (Onboarding) completada en 03.4. Fase 04 en curso: 04.1, 04.2, 04.3 y 04.6 completadas (NEXI Challenges cerrada como implementación local validada); 04.4 sigue abierta y pendiente de integración; 04.5.1 especificada, 04.5.2 completada como tarjeta aislada y 04.5.3 implementada localmente (avisos y estados especiales, conformidad visual 9/9) 04.5 cerrada localmente (40/40 comprobaciones manuales y 203/203 pruebas). Siguen pendientes 04.4 y la integración real; backend disponible y validado independientemente según actualización del 01/12/2026. Fase 05 en curso: 05.1, 05.2 y 05.3 completadas (05.3 validada manualmente, 16/16); 05.4 completada técnicamente y validada manualmente (7/7, sin observaciones); 05.5 pendiente de autorización. Los datos reales dependen de 04.4.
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

## Especificación del Onboarding 03.1 · 29/11/2026
- Estado verificado: rama `feat/fullstack-integration`, árbol limpio y `91c4e8d` publicado en origin.
- `docs/features/onboarding.md` define cuatro pasos (bienvenida, privacidad, experiencia y transición), rutas por hash con prefijo `#/`, guardas, retroceso y recarga, estado mínimo en `sessionStorage` sin PII, componentes, estados, responsive, accesibilidad, movimiento y 15 criterios de aceptación.
- El paso 3 produce el `modo` del contrato, de modo que `S0_modo` no se repite. Solo `solo` está disponible; los modos familiares aparecen deshabilitados con su motivo.
- No se usa API en la fase 03: la sesión la crea el primer turno de la fase 04.
- Sin React Router por ahora; se reevaluará en la fase 04 o 06 mediante un ADR.
- Coordinación abierta: el contrato no permite omitir `S0_aviso`, así que el aviso de privacidad se repetiría al iniciar la orientación.
- Solo documentación: sin código, dependencias, commit, push ni merge.

## Implementación del Onboarding 03.2 · 29/11/2026
- `features/onboarding`:
  - `routes.ts`: pasos, guardas y códigos de `modo`.
  - `OnboardingPage`: cuatro pasos con fondo degradado atenuado, patrón andino, progreso «Paso n de 4», NEXI ilustrado por paso, burbuja y panel animado.
  - `ExperienceSelector` con `experiencias.ts`.
- **Navegación:** `shared/navigation/hash.ts` (`navigate` y `useHash`). `App` enruta `#/onboarding/...` y los dos CTA de la Landing llevan a la bienvenida. «Atrás» usa `history.back()` cuando la entrada anterior es el paso previo (si no, `replace`). Las guardas y las rutas inválidas usan `replace`. «Salir» vuelve a `#inicio`.
- Solo «Solo yo» está disponible; los modos familiares aparecen deshabilitados con su motivo. «Comenzar orientación» queda deshabilitado y explicado sin `onComplete`.
- El paso de privacidad indica que es informativo y que el aviso formal `S0_aviso` se confirma al iniciar la orientación. El contrato no cambia.
- **Componentes reutilizados con cambios:**
  - `NexiAvatar` añade `size="lg"` (sin caja, hasta 224 px) y `caption`.
  - `OptionCard` deshabilitada ahora tiene borde discontinuo y texto `muted` legible en lugar de opacidad al 50 %.
  - `COMPROMISOS_PRIVACIDAD` es una fuente compartida entre la Landing y el Onboarding.
- **Accesibilidad y movimiento:** foco en el `h1` y `document.title` en cada paso; sin campos de texto; transiciones Motion de 250 ms, que se anulan con movimiento reducido.
- El estado solo vive en memoria: al recargar, las guardas vuelven al paso válido. La persistencia queda para 03.3.
- `npm test` 33/33 (14 nuevas: guardas, CTA de la Landing, recorrido completo, historial, `onComplete`, «Salir» y axe en ambos temas). Lint, typecheck, build, `git diff --check` y los 52 pares de contraste, correctos. JS 491,72 kB / 160,48 kB gzip, sin aviso de chunk.
- No se revisó en navegador real. Las expresiones de 256 px se muestran a un máximo de 224 px, así que pueden verse algo suaves en pantallas de densidad 2x.
- Sin dependencias, API simulada, cambios de backend o contrato, commit, push ni merge.

## Persistencia del Onboarding 03.3 · 29/11/2026
- `storage.ts`: estado `{ v: 1, privacidadVista, modo }` en `sessionStorage['nexora-onboarding']`, validado en tiempo de ejecución.
- Recuperación: el JSON corrupto, los tipos inválidos y las versiones incompatibles se descartan y se borran. Un modo no disponible pasa a `null` sin perder el avance. Con el almacenamiento bloqueado, el flujo sigue en memoria.
- La restauración aplica las guardas con un solo `replace`, sin `push` ni bucles. La guarda solo actúa sobre hashes del onboarding, para que salir a `#inicio` no redirija de vuelta.
- Limpieza al pulsar «Salir», la marca o «Volver al inicio», con el CTA de la Landing (reinicio) y al completar. Volver con el navegador conserva el avance.
- Entrega tipada: `onComplete(InicioOrientacion)` con `{ modo }`, que la fase 04 enviará con `session_id: null`. El CTA final sigue deshabilitado y `S0_aviso` queda para la orientación.
- No se guardan PII, texto libre, tokens ni ids de sesión, y no hay llamadas a la API.
- `npm test` 48/48 (15 nuevas: validación, restauración, recuperación, navegación y limpieza). Lint, typecheck, build y `git diff --check` correctos. JS 492,46 kB / 160,77 kB gzip.
- Sin cambios visuales, dependencias, backend, commit, push ni merge.

## Cierre 03.4 · 29/11/2026
- Alcance: los cambios sin commit corresponden a la especificación y al onboarding (03.1–03.3) y a los ajustes compartidos `NexiAvatar` y `OptionCard`. No hay llamadas de red en `src`.

### Pruebas automatizadas
- `npm test` 48/48. Sin regresiones en la Landing (5), el catálogo y los componentes compartidos (7), `NexiAvatar` (3) ni la integración de assets (3).
- Lint, typecheck, build y `git diff --check` correctos. Contraste: 52 pares AA de tokens declarados.
- Build: JS 492,46 kB / 160,76 kB gzip y CSS 492,55 kB / 47,54 kB gzip, sin aviso de chunk.

### Criterios de aceptación (`docs/features/onboarding.md` §12)
| # | Criterio | Evidencia |
|---|---|---|
| 1 | CTA de la Landing hacia la bienvenida | Prueba: ambos habilitados y navegación con el primero; el segundo comparte el mismo `onStart` |
| 2 | Cuatro pasos con NEXI, `h1`, progreso y título | Prueba del recorrido completo |
| 3 | Sin campos de texto ni PII | Prueba sin `input[type=text]` ni `textarea`; estado guardado validado |
| 4 | Solo «Solo yo»; «Continuar» exige selección | Prueba |
| 5 | Códigos de `modo` iguales a `S0_modo` y al contrato v0.2 | Revisión del código frente a `banco-preguntas.yaml` y `api-contract.md` |
| 6 | Atrás y Salir sin bucles; limpieza | Pruebas de historial y limpieza |
| 7 | Recarga, almacenamiento bloqueado y estado corrupto | Pruebas de persistencia |
| 8 | Guardas | Pruebas de `resolveStep` y de rutas |
| 9 | CTA final deshabilitado o con entrega de `{ modo }` | Pruebas |
| 10 | Sin red, dependencias ni cambios de backend o contrato | Búsqueda en el código y estado de git |
| 11 | Teclado, foco, axe en ambos temas y contraste | Pruebas de foco y axe; script de contraste. Axe no evalúa contraste en jsdom |
| 12 | Movimiento reducido | Pruebas ejecutadas con movimiento reducido simulado; sin prueba de la animación real |
| 13 | 320 px, escritorio, zoom al 200 % y ambos temas | Cubierto solo por la conformidad manual general; no se detallaron anchos ni zoom |
| 14 | Pruebas focalizadas y validaciones | Cumplido |
| 15 | Validación manual registrada aparte | Ver abajo |

### Validación manual
- El usuario confirmó su conformidad con la revisión visual y funcional del onboarding en la solicitud de cierre 03.4. Es una evidencia manual, independiente de las pruebas automatizadas. No se detallaron dispositivos, navegadores, anchos, zoom, lector de pantalla ni movimiento reducido real, así que no se atribuyen esas comprobaciones específicas.

Fase 03 completada. Sin funcionalidades ni dependencias nuevas, commit, push ni merge.

## Especificación 04.1 · 29/11/2026
- Estado verificado: rama correcta, árbol limpio y `cf6061b` publicado.
- `orientation.md`:
  - Elementos aprobados frente a propuestos y transición desde el onboarding (`InicioOrientacion` → primer turno con `session_id: null` y `modo`).
  - `S0_aviso` como pregunta genérica.
  - Arquitectura por capas: modelos de vista, adaptador, gateway y reducer.
  - Los 9 renderizadores, swipe accesible (gesto, botones, teclado y lista) y dilemas.
  - Carga, errores 404, 409, 422 y 429 con reintentos, aviso de riesgo y recomendaciones básicas.
  - Fixtures solo de desarrollo, carga diferida, 15 criterios y subfases 04.1–04.7.
- `challenges.md`: propuesta de tres miniretos locales (lógica, espacial y emprendimiento), con reflexión cerrada, `ResultadoReto` sin puntajes, `LocalChallengesAdapter` sin red y ninguna afirmación psicométrica.
- Decisiones registradas:
  - La sesión de orientación vive solo en memoria: no hay un endpoint de estado y se minimizan los datos.
  - Los modelos de vista internos permiten avanzar sin escribir a mano los tipos del contrato.
  - Se mantiene el enrutado por hash, a reevaluar en la fase 06.
- Sin código, dependencias, cambios de contrato, commit, push ni merge.

## Interfaz de experiencia vocacional 04.2 · 29/11/2026
- `features/orientation`:
  - `model/vista.ts`: modelos de vista internos, no tipos del contrato. `completitud` es `null` si no hay dato y nunca se calcula.
  - `questions/`: los 9 renderizadores con `QuestionFrame` (foco en el `h2`, ayuda, «Saltar», texto opcional y pista de validación) y `validacion.ts` (mínimo, máximo, siete notas y mensaje de 1 a 500 caracteres).
  - `ui/`: `OrientationShell` (NEXI por etapa, `StageProgress` y `ConversationLog` con `role=log`) y `resumen.ts`.
- **Swipe** (chunk diferido): arrastre con Motion (sin arrastre si hay movimiento reducido), botones, ← y → en la tarjeta, deshacer, anuncios `aria-live`, modo lista y envío vacío permitido.
- **Fixtures:** `fixtures/preguntas.fixture.ts`, copias literales del banco de preguntas y del ejemplo del contrato, marcados `__fixture`. Solo `opcion_multiple` lleva completitud (20, la del ejemplo). `feedback` usa la única carrera del contrato (C27).
- **Vista `#/dev/orientacion`:** solo en desarrollo y diferida, con el aviso «Datos de ejemplo». Sin controlador, red ni recomendaciones. El build de producción no contiene la feature ni los fixtures (comprobado buscando sus textos en `dist`).
- **Diferencias con la especificación:**
  - `RiskNotice` y `RecommendationCards` pasan a 04.5 para no inventar datos.
  - El área interactiva no es fija en móvil, porque el swipe y las notas no cabrían.
  - `notas_cursos` usa un `fieldset` por curso en lugar de una tabla.
  - `requiereCarrera` en `feedback` es un campo del modelo de vista; falta confirmar cómo lo expone OpenAPI.
- El onboarding y sus guardas no cambian, y el CTA final sigue deshabilitado.
- `npm test` 66/66 (18 nuevas: los 9 renderizadores, límites, saltar, swipe con botones, teclado, deshacer y lista, tipo desconocido, progreso, registro y axe en ambos temas). Lint, typecheck, build, `git diff --check` y los 52 pares de contraste, correctos. JS de producción sin cambios: 492,46 kB / 160,76 kB gzip.
- No se revisó en navegador real; el gesto de arrastre no se probó en jsdom.
- Sin dependencias, backend, commit, push ni merge.

### Validación manual de 04.2
- El usuario confirmó su conformidad visual con la interfaz 04.2 en la solicitud de 04.3. Es una evidencia manual, independiente de las 66 pruebas automatizadas de ese bloque. No se detallaron dispositivos, temas, navegador, gesto de arrastre, lector de pantalla ni movimiento reducido real, así que no se atribuyen esas comprobaciones.

## Estado de orientación 04.3 · 30/11/2026
- **`model/estado.ts`:** reducer puro con fases `inactivo`, `iniciando`, `pregunta`, `enviando`, `listo` y `error`, y un id de petición que descarta respuestas obsoletas. También bloquea `RESPONDER` mientras hay un envío en curso y conserva el `pendiente` para reintentar.
- **Tratamiento de errores:**
  - 409: muestra la pregunta pendiente y retira la burbuja no aceptada.
  - 422: vuelve a la misma pregunta (conserva la selección) con el mensaje del backend.
  - 404: ofrece «Empezar de nuevo».
  - 429 y fallos de red: «Reintentar».
- **`model/useOrientacion.ts`:**
  - Bloqueo síncrono contra el doble clic y validación previa (`respuestaValida`: pregunta vigente, códigos, límites, notas y mensaje).
  - `AbortController` con aviso de espera a los 10 s y límite a los 30 s, configurables.
  - Una cancelación propia no cuenta como error.
  - `reintentar` reenvía el mismo cuerpo sin duplicar el mensaje; `reiniciar` crea otra sesión con el mismo `modo`; `limpiar` vuelve al estado inicial.
- **Gateway:** `gateway/OrientationGateway.ts` define la interfaz y `ErrorOrientacion`. `gateway/produccion.ts` devuelve `null` hasta 04.4, así que no hay orientación ni fixtures en producción y el CTA del onboarding sigue deshabilitado.
- **Handoff:** `App` guarda `InicioOrientacion` en memoria y monta `OrientationPage` (diferida) solo con gateway e inicio. Sin ellos, `#/orientacion` muestra `SinSesion`, sin fingir una recuperación.
- **Recorrido simulado:** `fixtures/fixtureGateway.ts` sigue un guion fijo de 8 preguntas (sin `feedback`, que necesita recomendaciones reales). Ignora el contenido de las respuestas: no es un motor vocacional. Termina en un turno `ready` sin recomendaciones, marcado como fixture, y permite programar fallos 404, 409, 422, 429 y de red.
- **Vista `#/dev/orientacion`:** solo en desarrollo; ofrece «Catálogo por tipo» y «Recorrido simulado», con aviso visible.
- **«Salir»:** pide confirmación y limpia la sesión de memoria.
- No se persisten respuestas: nada va a `sessionStorage` ni a `localStorage`.
- `npm test` 85/85 (19 nuevas: reducer, guion y errores del fixture, transiciones, red con reintento, 404, 409, 422, 429, tiempo agotado, doble envío, respuesta tardía, limpieza, salida y `#/orientacion` sin sesión). Lint, typecheck, build, `git diff --check` y los 52 pares de contraste, correctos.
- **Build:** `index` 495,77 kB (162,09 kB gzip), `OrientationPage` 22,90 kB y `SwipeDeck` 5,49 kB, ambos diferidos. Una búsqueda en `dist` confirma que no hay textos de fixtures ni del recorrido simulado.
- Sin HTTP, dependencias, backend, commit, push ni merge. No se revisó en navegador real.

### Validación manual de 04.3
- El usuario confirmó la validación manual de 04.3 con 7 de 7 comprobaciones conformes, en la solicitud de 04.6.1. Es una evidencia manual, independiente de las 85 pruebas automatizadas. No se registró el detalle de cada comprobación, así que no se atribuyen verificaciones específicas más allá de esa conformidad.

## NEXI Challenges 04.6.1 · 30/11/2026
- `features/juegos`:
  - `tipos.ts` y `catalogo.ts`: «Conecta la solución», «Diseña tu espacio» y «Tu primer emprendimiento», con tipo de tarea, instrucciones, duración orientativa, icono Lucide, tono con tokens, espacio para ilustración y estado `pendiente` sin `cargar`.
  - `flujo.ts`: selección, inicio, jugando (con pasos), reflexión y resumen.
  - `adaptador.ts`: adaptador local sin red.
  - `ChallengesHub.tsx` y `ui/`: `RetoCard`, `RetoArte`, `ChallengeFrame` y `Reflexion`.
- **Los tres retos están pendientes** (04.6.2–04.6.4): se puede ver su detalle, pero «Empezar» está deshabilitado con el motivo y el reducer no permite iniciarlos. No se simula ningún juego.
- **Resultados tipados** (`ResultadoReto`): `completado` o `abandonado`, pasos y reflexión cerrada, sin aciertos, tiempos ni puntajes. Viven solo en memoria y no se persisten.
- **Devolución de NEXI:** neutral; repite lo que el estudiante declaró, sin interpretar ni sugerir carreras.
- **Carga diferida:** cada reto (`React.lazy` por `cargar`) y `#/dev/retos`, que existe solo en desarrollo; el build de producción no contiene textos de retos.
- **Accesibilidad y movimiento:** foco en el `h2` de cada fase, botones con nombre accesible, tarjetas con contraste AA y transiciones Motion que se anulan con movimiento reducido.
- El conteo de pasos vive en el reducer, no en una ref, por la regla de refs del compilador de React.
- `challenges.md` actualizada con los nombres e ids nuevos, la arquitectura y las subfases 04.6.1–04.6.5.
- `npm test` 95/95 (10 nuevas: catálogo, flujo, devolución, selector, axe en ambos temas, inicio, finalización y reflexión con un reto que solo existe en la prueba, abandono y ruta de desarrollo). Lint, typecheck, build, `git diff --check` y los 52 pares de contraste, correctos. JS de producción sin cambios: `index` 495,77 kB.
- Sin juegos, HTTP, persistencia, puntajes, integración con recomendaciones, dependencias, backend, commit, push ni merge. No se revisó en navegador real.

## NEXI Challenges 04.6.2 · «Conecta la solución» · 30/11/2026
- **`retos/conecta/grafo.ts`** (lógica pura y tipada): nodos `inicio`, `meta`, `normal` y `bloqueado`; aristas desde un mapa con ajustes; validación de conexiones; deshacer; nodos disponibles; victoria; solucionador de caminos; y vecino por dirección para el teclado.
- **Tableros:** tres («Primer circuito», «Rodeo» y «Atajos»), todos resolubles. Tienen 7, 2 y 2 caminos alternativos respectivamente, y todos incluyen obstáculos.
- **`LogicaConecta.tsx`** (tablero SVG):
  - Selección por ratón, táctil y teclado con foco itinerante (flechas, Enter o Espacio, Retroceso).
  - Tramos luminosos con Motion, vibración y anillo en los rechazos, nodos disponibles con anillo discontinuo, iconos y leyenda.
  - Anuncios `aria-live` y NEXI con mensajes neutrales.
  - Deshacer, reiniciar, siguiente tablero y terminar.
  - Ambos temas mediante variables de color y movimiento reducido sin animación.
- **Catálogo:** solo este reto pasa a `disponible`, con carga diferida. Los otros dos siguen pendientes. La reflexión y el resumen usan el flujo existente.
- Sin cronómetro, penalizaciones, rankings, puntajes ni inferencias de aptitud, y sin persistencia ni HTTP.
- `npm test` 109/109 (14 nuevas, más las pruebas de 04.6.1 ajustadas a un reto disponible): resolubilidad, conexiones inválidas, obstáculos, deshacer y reinicio, teclado, victoria en los tres tableros, axe en ambos temas, y finalización con reflexión y abandono dentro del flujo. Lint, typecheck, build, `git diff --check` y los 52 pares de contraste, correctos. El build de producción sigue sin retos (`index` 495,77 kB).
- No se revisó en navegador real; el tacto y el aspecto del brillo quedan para la revisión manual.

### Validación manual de 04.6.1 y 04.6.2
- El usuario confirmó una validación manual conjunta de 04.6.1 y 04.6.2 con 9 de 9 comprobaciones conformes, en la solicitud de 04.6.3. Es una evidencia manual, independiente de las 109 pruebas automatizadas. No se registró el detalle de cada comprobación, así que no se atribuyen verificaciones específicas más allá de esa conformidad.

## NEXI Challenges 04.6.3 · «Diseña tu espacio» · 30/11/2026
- **`retos/espacio/habitacion.ts`** (lógica pura y tipada):
  - Dimensiones con rotación, celdas, validación de límites, entrada despejada y superposición (indicando el mueble en conflicto).
  - Colocar o mover, rotar 90°, retirar, completar y contar soluciones.
- **Habitaciones:** dos («Tu cuarto» y «Sala de estudio compartida»), cada una con cinco muebles de distintas dimensiones y varias distribuciones válidas.
- **`EspacialDisena.tsx` y `MuebleSvg.tsx`:**
  - Habitación SVG con muros, puerta y entrada rayada, muebles ilustrados en SVG original y previsualización con ✓ o ✗.
  - Arrastre con ratón o táctil, selección de lista más celda y teclado completo (flechas, R, Enter, Suprimir, Escape), con botones equivalentes y anuncios `aria-live`.
  - NEXI con mensajes neutrales, Motion con movimiento reducido y ambos temas mediante variables.
- **Catálogo:** «Diseña tu espacio» pasa a `disponible`, con carga diferida. «Conecta la solución» no cambia y «Tu primer emprendimiento» sigue pendiente.
- Sin puntajes, cronómetro, inferencias de aptitud, HTTP ni persistencia.
- `npm test` 123/123 (14 nuevas, más las pruebas de catálogo ajustadas): soluciones múltiples, límites, colisiones, entrada, rotación, retiro y completado, colocación por toque con previsualización, teclado completo, arrastre y toque, reinicio y avance, axe en ambos temas, y reflexión y abandono dentro del flujo. Lint, typecheck, build, `git diff --check` y los 52 pares de contraste, correctos. El build de producción sigue sin retos (`index` 495,77 kB).
- No se revisó en navegador real. El arrastre táctil y el tamaño de las celdas en móvil (unos 44 px a 320 px de ancho) quedan para la revisión manual.

### Validación manual de 04.6.3
- El usuario confirmó la validación manual de 04.6.3 con 11 de 11 comprobaciones conformes, en la solicitud de 04.6.4. Es una evidencia manual, independiente de las 123 pruebas automatizadas. No se registró el detalle de cada comprobación, así que no se atribuyen verificaciones específicas más allá de esa conformidad.

## NEXI Challenges 04.6.4 · «Tu primer emprendimiento» · 30/11/2026
- **`retos/emprende/negocio.ts`** (lógica pura y tipada, en soles enteros ficticios): lectura y validación de cantidades (enteros, negativos, máximo de 99 y presupuesto), inversión, presupuesto disponible, máximo comprable, simulación determinista (ventas, ingresos, saldo, diferencia, sobrantes y demanda no atendida) y relato neutral.
- **Escenarios:** dos («Kiosco de la feria escolar» y «Puesto de manualidades») con S/ 100. En ambos la demanda total supera el presupuesto, y admiten estrategias distintas.
- **`EmprendePrimer.tsx` y `ProductoSvg.tsx`:**
  - Tienda visual con toldo y productos SVG originales, botones + y − y campo numérico con validación asociada.
  - Medidor de presupuesto animado, resultado con resumen y tabla accesible, y barras Motion.
  - Ambos temas, teclado y movimiento reducido.
- **Catálogo:** el tercer reto pasa a `disponible`, así que los tres son jugables. Las pruebas de estado pendiente usan ahora una variante del catálogo que solo existe en la prueba.
- Sin dinero real, cronómetro, puntajes, inferencias de aptitud, HTTP ni persistencia.
- `npm test` 137/137 (14 nuevas, más las pruebas de catálogo ajustadas): cálculos, determinismo, límites, lectura de cantidades, máximo comprable, estrategias distintas, relato sin calificativos, botones + y −, presupuesto, errores de entrada, tienda con inventario y ventas, otra estrategia, reinicio y escenario siguiente, axe en ambos temas, y reflexión y abandono dentro del flujo. Lint, typecheck, build, `git diff --check` y los 52 pares de contraste, correctos. El build de producción sigue sin retos (`index` 495,77 kB).
- No se revisó en navegador real.

### Validación manual de 04.6.4
- El usuario confirmó la validación manual de 04.6.4 con 11 de 11 comprobaciones conformes, en la solicitud de 04.6.5. Es una evidencia manual, independiente de las 137 pruebas automatizadas. No se registró el detalle de cada comprobación, así que no se atribuyen verificaciones específicas más allá de esa conformidad.

## NEXI Challenges 04.6.5 · Validación integral · 30/11/2026
- **Revisión de `features/juegos`:**
  - Los tres retos comparten el marco «Salir del reto», el aviso «Sin tiempo ni puntaje», NEXI con mensajes neutrales, «Terminar…» y la reflexión común.
  - La búsqueda en el código no encontró `fetch`, `XMLHttpRequest`, `localStorage`, `sessionStorage` ni `indexedDB`. «Puntaje» solo aparece en textos de «sin puntaje».
- **Defecto comprobado y corregido:** pérdida de foco al cambiar de vista. Una sonda en jsdom confirmó que el foco caía en `body` en cuatro casos: «Siguiente tablero», «Colocar aquí», «Abrir la tienda» y «Probar otra estrategia». La corrección mínima lleva el foco al inicio del nuevo tablero, a la habitación (también tras «Retirar», «Cancelar» y «Siguiente habitación») o al encabezado del resultado o de la tienda. No hubo otros cambios ni refactorizaciones.
- **`Integral.test.tsx`** (8 pruebas):
  - Los siete escenarios (tres tableros, dos habitaciones y dos negocios).
  - Por cada reto: reflexión de opciones cerradas sin preselección ni texto; resultado con solo cuatro claves, que separa pasos de intereses; resumen neutral sin cifras ni términos de aptitud; reentrada limpia; abandono sin reflexión; y ninguna llamada a `fetch` ni a `Storage.setItem`.
  - Estado descartado al desmontar.
  - Tres regresiones de foco.
- **Carga diferida:** cada reto se descarga al elegirlo. La ruta `#/dev/retos` es solo de desarrollo; el build de producción no contiene textos de retos (comprobado en `dist`) y la exclusión se mantiene hasta acordar la integración.
- **Movimiento reducido:** las pruebas se ejecutan con movimiento reducido simulado. La documentación del adaptador local y de la integración pendiente está en `challenges.md` §7, sin contratos inventados.
- `npm test` 145/145. Lint, typecheck, build, `git diff --check` y los 52 pares de contraste, correctos. `index` 495,77 kB, sin cambios.
- **Cierre:** 04.6 queda cerrada como implementación local validada. Pendientes: el selector bajo las recomendaciones (tras 04.5), ilustraciones originales, revisión de textos con el equipo e integración con backend, que requiere un acuerdo contractual.
- No se revisó en navegador real en este bloque. Sin dependencias, commit, push ni merge.

## Auditoría 04.4.0 y especificación 04.5.1 · 30/11/2026
- Auditoría previa: fetch realizado; frontend 23db58a, origin/main 0f5b4b9 y origin/feat/agent-core 1617a51. El backend publicado solo implementa GET /api/v1/health. Faltan rutas/modelos de orientación y exportación OpenAPI; 04.4 permanece abierta y bloqueada, sin gateway HTTP ni CTA habilitado.
- Creado [recommendations.md](features/recommendations.md): requisitos confirmados de v0.2, propuestas visuales y dependencias; resultados ≥3 alternativas, campos trazables, ausencias, riesgo, feedback, código de retorno y modelos internos sin DTO manual.
- El contrato solo aporta una carrera de ejemplo (C27). Se especifican fixtures de componente y casos negativos; el ready válido con tres carreras distintas queda pendiente de datos aprobados. No se inventan carreras, razones, puntuaciones ni porcentajes.
- Challenges: selector opcional propuesto bajo resultados válidos; adaptador local sin efecto sobre recomendaciones. Se conserva exclusión de producción hasta acordar integración conforme a challenges.md.
- Actualizado plan frontend. Solo tres archivos documentales; sin implementación, dependencias o modificación del contrato.
- Verificación documental: correspondencia de campos con v0.2, enlaces locales, alcance y git diff --check. Las 145/145 pruebas son evidencia previa de 04.6.5; no se reejecutaron en este bloque.
- 04.5.1 completada como especificación. 04.5 y fase 04 siguen abiertas.
## Tarjetas de recomendaciones 04.5.2 · 30/11/2026
- Rama `feat/fullstack-integration` verificada. Se conservaron los tres documentos pendientes de 04.5.1.
- `RecommendationCard` reutilizable y encabezado con NEXI neutral; modelo interno `RecomendacionVista`, separado del transporte. Razones destacadas, datos descriptivos/económicos, salidas laborales, resumen familiar plegable y fuente literal; faltantes explícitos, cero válido y rangos inválidos sin corrección silenciosa.
- Ruta diferida `#/dev/recomendaciones`, exclusiva de desarrollo, con una tarjeta y tres variantes: C27 documentada, datos parciales y ausentes. Sin turno ready, duplicación de carreras, HTTP ni estado vocacional simulado.
- Dataset revisado de forma acotada: cabecera y C27 en `backend/data/manantial-carreras.csv`. No contiene explicaciones ni evaluación económica personalizadas; el fixture transcribe solo el ejemplo C27 del contrato v0.2. No se generan recomendaciones a partir del CSV.
- HeroUI, Lucide, tokens de ambos temas y Motion con movimiento reducido; controles de 44px y foco visible. Sin dependencias añadidas.
- Validaciones: lint, typecheck (incluido en build), build y 159/159 pruebas (14 nuevas); axe en ambos temas. Contraste: 54 pares AA, mínimos de texto 4,59:1 claro y 5,30:1 oscuro. Búsqueda en JS de producción sin ruta, componente ni textos del fixture. `git diff --check` correcto.
- Las pruebas se ejecutan con movimiento reducido simulado; jsdom emite avisos de scrollTo no implementado en pruebas existentes. No hay validación visual manual de este bloque: quedan navegador real, responsive, lector de pantalla y activación nativa del desplegable con Enter.
- 04.5.2 completada como presentación aislada. 04.5 sigue abierta. 04.4 permanece bloqueada: backend publicado solo health, sin orientación ni OpenAPI. No implementados avisos de riesgo, comparador, Recharts ni selector Challenges.


### Validación visual de 04.5.2
El usuario confirmó 9/9 comprobaciones conformes al solicitar 04.5.3. Evidencia manual independiente de las 159 pruebas automatizadas; no se atribuye detalle adicional a las nueve comprobaciones.


## Avisos y estados especiales 04.5.3 · 30/11/2026
- Conservados los cambios locales de 04.5.1–04.5.2 en `feat/fullstack-integration`; registrada arriba la conformidad visual 9/9 del usuario.
- `RiskNotice` reutilizable muestra texto y recursos recibidos, sin diagnóstico, clasificación local ni enlaces añadidos. Aviso prioritario, NEXI en acompañamiento y solo pregunta R_ recibida; sin ella se ofrece salida local.
- `ResultadosPanel` y comprobación común de integridad: ausentes, inválidos e incompletos no aparentan éxito ni permiten feedback. Mínimo tres identidades distintas con campos esenciales; no completar, ordenar ni deduplicar datos. La validación del catálogo sigue a cargo del backend.
- `OrientationPage` y `useOrientacion` permiten preguntas coexistentes con ready conforme, validan identidad de carrera de feedback y bloquean metadata sin confirmar. Reutilizan recuperación, cancelación y errores existentes; sin reenvío automático ante ready inválido.
- Foco en aviso/resultados/error, anuncios breves, ambos temas, responsive y movimiento reducido. Resultados en chunk diferido independiente (6,77 kB); fixtures negativos y ruta dev ausentes del JS de producción.
- Ampliados fixtures de estructura negativos sin nuevos datos profesionales. Pruebas positivas de composición con identidades abstractas solo en tests; no se presentan como carreras ni se exportan a desarrollo.
- Actualizados recommendations.md y orientation.md. Validaciones: lint, typecheck (incluido en build), build, axe en ambos temas y 54 pares de contraste AA correctos. La ejecución inicial de npm test terminó con 177/180 y tres timeouts de 5 s (dos pruebas existentes de Challenges y una nueva de aviso); la repetición completa con `node node_modules/vitest/vitest.mjs run --maxWorkers=1` pasó 180/180, sin ampliar timeouts ni cambiar pruebas para ocultarlos. Son 21 pruebas nuevas. Persisten avisos conocidos de scrollTo de jsdom. `git diff --check` correcto; fixtures excluidos del JS de producción.
- 04.5.3 implementada localmente; revisión visual de este bloque pendiente. 04.5 y 04.4 permanecen abiertas: faltan backend de orientación, OpenAPI, ejemplos completos de aviso/ready y acuerdo sobre feedback. Sin HTTP, comparador, Challenges en resultados, dependencias nuevas, commit, push ni merge.

### Validación visual de 04.5.3
- El usuario confirmó la validación visual de 04.5.3 con 9 de 9 comprobaciones conformes, en la solicitud de 04.5.4.1. Es una evidencia manual, independiente de las 180 pruebas automatizadas. No se registró el detalle de cada comprobación, así que no se atribuyen verificaciones específicas más allá de esa conformidad.

## Catálogo de recursos visuales de carreras 04.5.4.1 · 30/11/2026
- Estilo B+D aprobado: ilustraciones 3D cinematográficas con identidad Human-Centered Premium.
- **Fuente:** `backend/data/manantial-carreras.csv` (UTF-8 con BOM), con 40 carreras: 26 universitarias y 14 programas técnicos. Se extrajeron `id`, `nombre`, `tipo` y `area` exactos, sin inventar carreras.
- **`shared/assets/carreras/carrera-assets.ts`:**
  - Manifiesto tipado (`CareerId`) con nombre oficial, tipo, área, nombre de archivo WebP y concepto visual de cada carrera.
  - `crearResolver` y `resolverImagenCarrera` resuelven por `career_id` y devuelven `disponible`, `pendiente` (con su área para el fallback) o `desconocida` (no se adivina).
  - La glob de Vite solo incluye los archivos existentes y entrega URLs; las imágenes se cargarán con `loading="lazy"`.
- **Documentación:** `docs/features/carrera-assets.md` (catálogo completo con estado pendiente, reglas y guía de estilo), un README en el directorio y `public/licenses/carreras-ilustraciones.md` (procedencia de imágenes generadas con IA, sin licencias supuestas).
- No se generaron imágenes ni se añadieron archivos gráficos, y `RecommendationCard` no cambia.
- **Hoja de ruta:** 04.5.4 son los recursos visuales y 04.5.5 la incorporación de NEXI Challenges (`recommendations.md` §11.1 y `plan-frontend.md`).
- **Pruebas:** `carrera-assets.test.ts` (4) compara el manifiesto con el CSV oficial (importado con `?raw`), y verifica la unicidad y el formato de los archivos, el estado pendiente de todas las carreras y la resolución disponible o desconocida.
- `vitest run --maxWorkers=1` 184/184 (4 nuevas), sin timeouts. Lint, typecheck, build, `git diff --check` y los 54 pares de contraste, correctos. El build no contiene imágenes de carreras, porque aún no hay archivos (`index` 495,78 kB).
- Sin dependencias, commit, push ni merge.

## Integración visual piloto 04.5.4 · 30/11/2026
- **Originales:** seis PNG de 1672 × 941 px en `D:\Hackathon Hack[CIS] UNI\carreras-originales\`, fuera del repositorio y sin modificar. Sus nombres descriptivos no coincidían con el manifiesto, así que se asignaron por contenido frente al concepto de cada carrera (revisión de una hoja de miniaturas): -1 a -4 son C01–C04, -5 es C27 y -6 es C28 (el número no corresponde a C05 ni a C06). Detalle en `carrera-assets.md`.
- **Conversión** con Pillow (sin instalaciones): recorte *cover* a 640 × 360 y WebP calidad 85. Pesos: de 2158,9, 2200,4, 2353,9, 2172,1, 2200,3 y 2230,2 kB a 47,7, 48,8, 54,4, 46,6, 48,9 y 48,4 kB. En total, de 13 315,8 kB a 294,8 kB, todos dentro del objetivo de 30 a 60 kB.
- **`ui/CarreraImagen.tsx`:** cabecera 16:9 decorativa resuelta por `career_id`, con tamaño reservado, `object-cover`, `loading="lazy"` y `decoding="async"`. Usa fallback por área (8 áreas del CSV) para las pendientes y fallback genérico para ids desconocidos y errores de carga; el estado de error se reinicia con `key`.
- **`RecommendationCard`:** solo se añadió la cabecera al inicio. La jerarquía de texto, el `h2` y los fallbacks de datos no cambian.
- **Laboratorio `#/dev/recomendaciones`:** la opción «Recursos visuales de las 40 carreras» (`dev/GaleriaCarreras.tsx`) muestra datos oficiales del manifiesto, no recomendaciones. Incluye el recuento de 6 de 40 y los dos casos de fallback genérico.
- **Procedencia:** ChatGPT queda registrado como herramienta; el modelo, la fecha, el autor de la instrucción y los términos de uso siguen pendientes, sin suponer licencias.
- `vitest run --maxWorkers=1` 193/193 (9 nuevas, más la prueba del manifiesto actualizada): resolución, carga diferida y dimensiones, fallbacks por área, desconocida y error, reinicio por `key`, regresión de la tarjeta, axe en ambos temas y galería. Lint, typecheck, build, `git diff --check` y los 54 pares de contraste, correctos.
- **Build:** `index` 495,78 kB, sin cambios. Las seis WebP se emiten como recursos que solo se piden al mostrarse una tarjeta. La galería de desarrollo y los fixtures no están en `dist`.
- No se revisó en navegador real. Sin cambios de backend ni de contrato, dependencias, commit, push ni merge.

### Validación manual de 04.5.4
- El usuario confirmó su conformidad manual con la integración visual de carreras (10 de 10), en la solicitud de 04.5.5. Es una evidencia manual, independiente de las 193 pruebas automatizadas. No se atribuyen comprobaciones específicas más allá de esa conformidad.
- Las 34 ilustraciones restantes quedan como **trabajo delegado no bloqueante**: se incorporan con el nombre del manifiesto y aparecen solas, sin cambiar código.

## NEXI Challenges bajo resultados 04.5.5 · 30/11/2026
- **`features/juegos/RetosEnResultados.tsx`:** selector opcional con NEXI, los tres retos del catálogo y el mensaje «jugar no modifica tus recomendaciones ni mide tus capacidades».
  - Despliega en el mismo lugar el `ChallengesHub` de 04.6 (reutilizado, sin duplicar), con carga diferida del hub y de cada reto.
  - Al cerrar, el foco vuelve a «Ver retos».
- **`ResultadosPanel`:** lo monta solo con resultados `validos`, condicionado a `import.meta.env.DEV`. En producción no se incluye: el build no contiene textos de retos, comprobado en `dist`.
- **Prioridades:** el aviso de riesgo tiene prioridad, porque sustituye al panel. Con resultados ausentes, inválidos o insuficientes no se ofrece.
- **Conservación:** se mantienen las recomendaciones, el historial y la selección de la pregunta de feedback pendiente. El feedback se envía igual tras jugar. «Ver retos» está deshabilitado durante una espera.
- **Sin efecto:** no hay turnos adicionales, `fetch`, `Storage` ni puntajes.
- **Laboratorio:** `#/dev/recomendaciones` → «NEXI Challenges bajo resultados (composición aislada)».
- **Limitación documentada:** no hay un ready válido aprobado, así que la integración se prueba con las sondas `test-a/b/c` de prueba, sin inventar carreras ni relajar invariantes (`recommendations.md` §15).
- `vitest run --maxWorkers=1` 203/203 (10 nuevas: ubicación y mensaje; juego con finalización, repetición y abandono conservando tarjetas, historial y feedback, sin red ni almacenamiento, con restauración de foco; feedback tras jugar; bloqueo durante la espera; axe en ambos temas; sin selector para ausentes, insuficientes, inválidos y aviso). Lint, typecheck, build, `git diff --check` y los 54 pares de contraste, correctos.
- **Build:** `index` 495,78 kB (sin cambios) y `ResultadosPanel` 21,21 kB.
- En las pruebas nuevas se amplió a 5 s la espera de la primera carga del chunk diferido de resultados; no se cambiaron otras pruebas.
- No se revisó en navegador real. Sin dependencias, backend, contrato, commit, push ni merge.

## Cierre local de 04.5 · 30/11/2026
- **Validación manual de 04.5.5:** el usuario confirmó 12 de 12 comprobaciones conformes. En total, 04.5 suma **40/40 comprobaciones manuales**: 04.5.2 (9), 04.5.3 (9), 04.5.4 (10) y 04.5.5 (12). Es una evidencia manual, independiente de las **203/203 pruebas automatizadas** de la última ejecución con `--maxWorkers=1`; no se repitieron las pruebas en este cierre.
- **Alcance cerrado en local:**
  - Tarjeta de recomendación.
  - Avisos y estados especiales.
  - Recursos visuales de carreras (6 ilustraciones).
  - NEXI Challenges bajo resultados válidos, solo en desarrollo.
- **Pendientes no bloqueantes:** 34 ilustraciones de carreras delegadas. Se incorporan con el nombre del manifiesto, sin cambiar código.
- **Pendientes del backend:** 04.4 (rutas de orientación, OpenAPI y ejemplos completos de ready y aviso), la integración real, el acuerdo sobre la metadata de feedback, la nota familiar y el código de retorno con datos reales, y la habilitación de NEXI Challenges en producción, que requiere acuerdo contractual.
- **Auditoría:**
  - Los cambios sin commit se limitan a orientación y resultados, recursos de carreras, `RetosEnResultados` y documentación.
  - No hay secretos, archivos `.env`, temporales ni builds versionados.
  - `git diff --check` no reporta errores; solo avisos de fin de línea LF/CRLF.
- Sin cambios de código funcional, commit, push ni merge.

## Especificación del perfil vocacional 05.1 · 30/11/2026
- Estado verificado: `feat/fullstack-integration`, `8f80107` publicado y árbol limpio al iniciar.
- **Auditoría:**
  - `Perfil` (`updated_profile`) aporta intereses, fortalezas, notas, presupuesto (límite inferior del rango), preferencia y preocupación; **aún no se mapea** porque depende de 04.4.
  - La completitud, la etapa y las recomendaciones (afinidades, estado económico, viabilidad y pensiones con origen) ya están mapeadas.
  - Los pesos G/C/V y los puntajes son internos del backend y **están ausentes** del contrato.
  - P01–P10 son fixtures ficticios oficiales válidos.
  - NEXI Challenges queda excluido.
- **Clasificación** (`vocational-profile.md` §3):
  - Disponibles: intereses, fortalezas, notas, presupuesto, preferencia, preocupación, completitud y restricciones por alternativa.
  - Derivados justificables: ambición, preocupaciones y prioridades **declaradas** de la sesión (sin pesos), comparación de presupuesto y pensión, y resumen declarativo con plantilla.
  - Ausentes: pesos, puntajes, resumen redactado y FODA.
- **Visualizaciones aptas:** notas ordinales autodeclaradas y presupuesto frente a pensión referencial, cada una con su tabla equivalente. No se usan radares, porcentajes ni índices.
- **Recharts:** 3.11.3 es compatible con React 19, pero **requiere el peer `react-is`** (habrá que añadir `react-is@19.3.1`). Se recomienda 3.10.1, o 3.11.x cuando cumpla dos semanas. Se instala en 05.3, previa autorización y midiendo el bundle. No se instaló nada.
- **Decisiones:**
  - Pestañas en la misma página («Tus opciones» y «Tu perfil»), sin ruta nueva para no perder la sesión en memoria.
  - No se muestran edad, grado ni ciudad.
  - La FODA no se implementa en el frontend: requiere campos del backend o un panel declarativo sin la etiqueta FODA.
- **Bloqueos:** 04.4 (`updated_profile` real), la decisión sobre la FODA, la autorización de Recharts y la confirmación con el backend sobre el origen de `preferencia` y `preocupacion`.
- Subfases 05.1–05.5 registradas en `plan-frontend.md`. Sin código, dependencias, backend, contrato, commit, push ni merge.

## Interfaz del perfil vocacional 05.2 · 30/11/2026
- **Decisiones del usuario:** la FODA se sustituye por «Mi mapa de autoconocimiento», con cuatro cuadrantes y solo información declarada y trazable. Recharts queda autorizado para 05.3, previa verificación, sin instalar.
- **`features/perfil`:**
  - Modelos internos (`PerfilVista` sin edad, grado, ciudad, preferencia ni preocupación).
  - Lógica pura: declaraciones solo de opciones cerradas aceptadas (S3_ambicion, S4_* y S3_preocupacion), mapa, estado y resumen por plantilla.
  - `PerfilPanel` diferido (6,71 kB): cabecera NEXI, resumen, mapa y notas con letras, sin números.
  - Fixtures P01–P10 generados del CSV oficial y verificados por una prueba.
  - `#/dev/perfil`, solo en desarrollo.
- **Orientación:**
  - Pestañas ARIA propias «Tus opciones» y «Tu perfil», con flechas, Inicio y Fin.
  - Los paneles inactivos se ocultan sin desmontarse. La pregunta pendiente se oculta con el perfil y conserva su selección, igual que las recomendaciones, los retos y el historial.
  - Solo aparecen con resultados válidos y sin aviso.
  - `EstadoOrientacion.declaraciones` se registra solo en `EXITO` y se borra al reiniciar.
  - `TurnoVista.perfil` queda opcional, a la espera del adaptador de 04.4; hasta entonces, en la orientación real se ve el estado ausente.
- **Privacidad:** `preferencia` y `preocupacion` no se copian (pueden ser texto libre sin confirmar). No hay persistencia, red, puntajes ni datos de Challenges.
- `vitest run --maxWorkers=1` 223/223 (20 nuevas: sincronía con el CSV y campos omitidos, reglas de declaración, mapa, resumen y estado, panel completo, parcial, ausente y con presupuesto 0, privacidad, axe en ambos temas, pestañas con teclado, conservación sin red ni almacenamiento, perfil ausente, prioridades desde un dilema aceptado, sin pestañas con aviso o resultados insuficientes, declaraciones en el reducer y laboratorio). Lint, typecheck, build, `git diff --check` y los 54 pares de contraste, correctos.
- **Build:** `index` 495,80 kB. La búsqueda en `dist` no encuentra fixtures de perfil ni el laboratorio.
- Tras la validación completa solo se simplificó una aserción de privacidad en `Perfil.test.tsx`; se volvieron a ejecutar sus 10 pruebas, lint y `git diff --check`.
- No se revisó en navegador real. Sin dependencias, backend, contrato, commit, push ni merge.

### Validación manual de 05.2
- El usuario confirmó la validación manual de 05.2 con 12 de 12 comprobaciones conformes, en la solicitud de 05.3. Es una evidencia manual, independiente de las 223 pruebas automatizadas.

## Visualizaciones con Recharts 05.3 · 30/11/2026
- **Dependencias** (autorizadas): `recharts@3.10.1` y `react-is@19.3.1`, con versión exacta y sin `--force` ni `--legacy-peer-deps`. Se añadieron 37 paquetes, 0 vulnerabilidades y `npm ls --all` sale limpio.
- **Archivos nuevos:** `perfil/model/graficos.ts`, `perfil/ui/ChartFrame.tsx`, `perfil/ui/SeccionNotas.tsx`, `perfil/ui/SeccionPresupuesto.tsx`, `perfil/ui/charts/NotasChart.tsx`, `perfil/ui/charts/PresupuestoChart.tsx` y `perfil/Graficos.test.tsx`.
- **Archivos modificados:** `PerfilPanel` (secciones V1 y V2), `OrientationPage` (pasa las recomendaciones al perfil), `DevPerfilPage` (caso P01 + C27), `Perfil.test.tsx` (adaptada a la tabla), `package.json` y el lockfile, `frontend/README.md` (versiones) y `vocational-profile.md` §15. Se eliminó `NotasDeclaradas.tsx` (05.2), sustituido por `SeccionNotas`.
- **Decisiones:**
  - **V1:** puntos ordinales C → AD. Por una limitación de Recharts 3.10.1 con ejes de categorías, la posición se dibuja con el índice de `LETRAS` solo dentro del componente; no se muestra ni forma parte del dominio.
  - **V2:** solo rangos válidos, en soles mensuales en ambos lados, con origen y «Dato no disponible», sin inferir asequibilidad.
  - Tabla equivalente con conmutador, y respaldo a la tabla si el chunk falla.
- **Tamaños antes y después:**
  - `index` pasa de 495,80 a 495,82 kB (162,11 → 162,12 kB gzip), sin cambio relevante.
  - `PerfilPanel` pasa de 6,71 a 12,29 kB (4,04 kB gzip).
  - Nuevos chunks diferidos: `CartesianChart` (Recharts) 353,91 kB / 103,01 kB gzip, `PresupuestoChart` 25,58 kB, `NotasChart` 15,43 kB y un icono compartido de 0,28 kB.
  - `OrientationPage` pasa de 32,14 a 32,19 kB.
  - Recharts **no** está en `index` (comprobado en `dist`).
- **Pruebas:** `vitest run --maxWorkers=1` 234/234 (11 nuevas: datos V1 y V2, renderizado de ejes, puntos, rangos y línea, conmutador, respaldo ante fallo, tablas equivalentes con origen, ausencias, sin asequibilidad y axe en ambos temas). Lint, typecheck, build, `npm ls`, `git diff --check` y los 54 pares de contraste, correctos. No hay fixtures en `dist`.
- **Limitaciones:**
  - jsdom no tiene layout, así que el renderizado se probó con un contenedor de tamaño fijo solo en el test.
  - El aspecto, los tooltips y el teclado de Recharts no se revisaron en navegador real.
  - V2 con datos reales depende de 04.4; solo se usó la pareja autorizada P01 + C27.
- Sin backend, contrato, commit, push ni merge.

### Validación manual de 05.3
- El usuario aprobó la validación manual de 05.3 con 16 de 16 comprobaciones, sin observaciones, y aceptó las 234/234 pruebas automatizadas. Es una evidencia manual, independiente de las pruebas. **05.3 queda completada y validada manualmente.** La integración real sigue condicionada a 04.4.

## Mapa de autoconocimiento 05.4 · 30/11/2026
- **Cambios:**
  - `DeclaracionVista` añade `pregunta`, el texto original recibido. `preguntaId` sigue siendo el identificador estable para reemplazar respuestas sin duplicar.
  - `ItemMapa` añade una `clave` estable y un `contexto` (la pregunta) solo en las elecciones de la sesión.
  - `MapaAutoconocimiento` muestra la elección en primer plano y la pregunta como contexto secundario. El origen se deriva de los elementos de cada cuadrante y un cuadrante vacío no tiene origen; se quitó el pie genérico.
  - Fixture de desarrollo `fixtures/declaraciones.fixture.ts`, con preguntas y etiquetas literales del banco oficial construidas con la regla productiva, solo en el caso «P01 + C27 + elecciones de ejemplo del banco oficial» de `#/dev/perfil`. No hay rutas nuevas, no cambia P01–P10 y no se usa en producción.
- **Pruebas:**
  - `MapaContexto.test.tsx` (9 pruebas): contexto, reemplazo, claves únicas con etiquetas repetidas, jerarquía visual, origen real por cuadrante, privacidad (sin texto libre), axe en ambos temas y fixture.
  - Se adaptaron `Perfil.test.tsx` y `PerfilEnOrientacion.test.tsx` a `pregunta`.
- **Estabilidad de `PerfilEnOrientacion.test.tsx`:** fallaba de forma intermitente por una carrera de la prueba.
  - Se precargan los chunks diferidos y la prueba espera a que los resultados estén montados y sus efectos de montaje aplicados antes de interactuar.
  - **Observación, fuera del alcance de 05.4:** cuando llegan resultados con feedback, el foco de llegada (04.5.3) queda en «Caminos para explorar» o en el título de la pregunta, según si el chunk de resultados ya estaba en caché. Se propone unificarlo en 05.5.
- **Resultados:** 243/243 pruebas (baseline de 234 más 9 nuevas). La suite se ejecutó en tres tandas consecutivas (`juegos`: 60, `orientation`: 101 y el resto: 82), porque en ejecución única el equipo tenía unos 1,3 GB de memoria libre y los workers de Vitest terminaban de forma inesperada. Esos fallos son del entorno; los archivos afectados pasan al ejecutarse por separado.
- Typecheck, lint, build y `git diff --check` correctos. `PerfilPanel` ocupa 12,79 kB, `index` sigue en 495,82 kB y no hay fixtures en `dist`. Sin dependencias, rutas ni tipos del backend.
- **05.4 cerrada técnicamente y validada manualmente (7/7)** el 01/12/2026. La integración real sigue condicionada a 04.4.

### Cierre técnico y validación manual de 05.4 · 01/12/2026
05.4 queda completada técnicamente y validada manualmente: el usuario confirma **7/7 aprobadas, sin observaciones**:
1. Prioridades con tres elecciones y sus preguntas.
2. «Me da igual» contextualizado con «¿Y entre estas dos?».
3. Preocupaciones correctamente representadas.
4. Origen correcto de cada cuadrante.
5. Estados vacíos sin etiquetas de origen incorrectas.
6. Temas claro, oscuro y móvil aprobados.
7. Lector de pantalla anuncia el contexto de las respuestas.

La conformidad manual es independiente de las **243/243 pruebas** de la última suite, ejecutada en tres lotes consecutivos (60 + 101 + 82), y de lint, typecheck y build registrados en 05.4. En esta intervención documental no se repitieron suites ni validaciones visuales. El cierre es local: los datos reales siguen condicionados a **04.4**; **05.5 no se implementó ni se cerró**. Se mantiene para 05.5 la observación previa sobre el foco de llegada con resultados y feedback.

### Backend disponible: evidencia independiente · 01/12/2026
Según la confirmación del usuario del 01/12/2026, `origin/feat/agent-core` en `d301f24` está ejecutándose en un worktree independiente en `http://127.0.0.1:8000`, con proveedor de reglas y sesiones en memoria. Python 3.12.10; 199/199 pruebas, Ruff y pip check aprobados; Swagger, OpenAPI y `GET /api/v1/profiles` responden HTTP 200. Es validación independiente del backend, no prueba de integración frontend. No se reconsultó el servicio ni se modificó su worktree en este cierre. Gemini, OpenRouter y Supabase no se declaran verificados.

### Preparación del checkpoint · 01/12/2026
- Rama y HEAD comprobados: `feat/fullstack-integration`, `8f80107`; 05.1–05.4 siguen sin commit. Alcance local: documentación SDD/README, `features/perfil`, sus pruebas y fixtures, ruta de desarrollo, pestañas y retención de declaraciones en orientación, `package.json` y lockfile (Recharts/react-is).
- Propuesta, sin staging ni commits: (1) `feat(frontend): add vocational profile, charts and self-knowledge map` con código, pruebas, fixtures, dependencias/lockfile y README; (2) `docs(frontend): close 05.4 and record backend readiness` con los tres documentos SDD. Los cambios de subfases comparten archivos: evitar reconstruir artificialmente checkpoints intermedios.
- Comprobación de esta intervención: revisión de estado/alcance y `git diff --check`. Solo se editaron los tres documentos solicitados; no se modificó código funcional, dependencias ni backend.

## Cliente HTTP 04.4.4 · 02/12/2026
- Se preservaron los cambios locales de Codex (04.4.2–04.4.3) sin modificarlos: contrato, ejemplos, generador, tipos y adaptadores.
- **Archivos nuevos en `src/shared/api/`:**
  - `config.ts`: normaliza y valida `VITE_API_BASE_URL` (http/https absoluta, sin credenciales, parámetros ni fragmento). Elimina un `/api/v1` final para no duplicarlo y la lee solo bajo demanda.
  - `validacion.ts`: combinadores tipados contra los tipos generados (`Validador<Contrato[...]>`) para `Salud`, `PerfilDemo[]`, `TurnoRespuesta` (con `Perfil` estricto, `Pregunta`, `Opcion`, `Recomendacion`, `Aviso`) y `ErrorRespuesta`. Comprueban campos obligatorios, enumeraciones, nulabilidad, enteros y rangos, longitudes, máximos de lista y UUID v4. Construyen objetos nuevos solo con campos contractuales y rechazan claves extra donde el contrato fija `additionalProperties: false`. Sin `any`; la única conversión está en el combinador `objeto`, tras validar cada clave.
  - `errores.ts`: `ApiError`, con los tipos `http`, `red`, `timeout`, `cancelada`, `respuesta_invalida` y `configuracion`, más `procesamientoIncierto` en POST tras el envío.
  - `cliente.ts`: `crearClienteApi` con `salud`, `perfiles`, `turno` y `retomar`.
- **Decisiones:**
  - Un único intento por operación, sin reintentos.
  - Timeout centralizado de 30 s, igual que `TIEMPOS.limiteMs` (orientation.md §9).
  - Cancelación externa mediante `AbortSignal`, con temporizador y listener limpiados en `finally`.
  - `credentials: 'omit'` y `cache: 'no-store'`. `Content-Type` solo en POST.
  - Del 409 se conserva **únicamente** `pregunta_pendiente` (validado con el patrón del contrato) y del 422 **solo** `campos` (`campo` y `motivo`). El resto de `detalle` y los cuerpos no contractuales se descartan, y los errores de validación informan la ruta del campo, nunca su valor.
  - El 400, 404, 413, 429, 500 y otros 5xx conservan status, código y mensaje si el cuerpo es contractual; si no, se usa un mensaje propio con código nulo.
- **Proyección de `patternProperties`:** revisada; no debilita el contrato (ver `frontend/contracts/README.md`).
- **Pruebas:** `cliente.test.ts` con 53 pruebas: URL, GET y POST, serialización, los seis ejemplos oficiales, presupuesto 0, null y fuera de rango, respuestas inválidas, JSON inválido o vacío, 400–503, 409 con ID pendiente, 422 saneado, red, timeout, cancelación, señal previa, sin reintentos, limpieza y sin peticiones al importar.
- **Comprobación con el backend vivo** (`127.0.0.1:8000`, solo lectura, sin crear sesiones): `GET /health` (contrato 0.2, proveedor reglas) y `GET /profiles` (P01–P10) pasan la validación con el cliente real, mediante una prueba temporal eliminada después.
- **Validación:** pruebas focalizadas 82/82 (53 del cliente y 29 del adaptador de Codex), `api:check` sin diferencias, typecheck, lint, build, `npm ls --all` y `git diff --check` correctos. Bundle: `index` sigue en 495,82 kB; el cliente aún no se importa desde la app y no aparece en `dist`.
- **Sin cambios:** UI, `gatewayProduccion()` (sigue en `null`), recorrido real, backend, dependencias y fixtures en producción. 04.4.5 queda pendiente de autorización.
- **Pendientes con el backend:** la recuperación tras un 409 (solo llega el ID), la idempotencia de los POST, la semántica del texto adicional y el historial de reanudación.

## Gateway vocacional real 04.4.5 · 02/12/2026
- **Archivos nuevos:**
  - `orientation/gateway/httpGateway.ts`.
  - `orientation/dev/DevOrientacionRealPage.tsx` (`#/dev/orientacion-real`, solo en desarrollo).
  - `orientation/HttpGateway.test.tsx`.
- **Archivos modificados, con cambios mínimos:**
  - `gateway/OrientationGateway.ts`: añade `incierto` y `preguntaPendienteId` al 409.
  - `model/estado.ts`: 409 sin pregunta → desincronización; bloqueo de `REINTENTAR` para `incierto` y desincronización; `turnosRecibidos`.
  - `ui/EstadoPaneles.tsx`: textos y botón «Empezar de nuevo».
  - `ui/OrientationShell.tsx` y `OrientationPage.tsx`: `claveTurno` para reiniciar la selección.
  - `App.tsx`: ruta del laboratorio.
  - `orientation.md` §17 y `plan-frontend.md`.
- **Funcionamiento:** el detalle está en `orientation.md` §17.
  - El gateway reutiliza el cliente, los tipos y los adaptadores, y conserva el `session_id` entregado por el controlador.
  - Solo responde a la última pregunta recibida.
  - Un 409 bloquea la sesión hasta reiniciarla, sin reconstruir la pregunta.
  - Un POST de respuesta sin confirmación pasa a `incierto`, sin reintento, y conserva `envioIncierto` (sesión y pregunta) para 04.4.6.
  - El controlador gobierna el tiempo (30 s) y el cliente del gateway usa 35 s como red de seguridad.
- **Concurrencia** (controlador existente, verificado): un único envío activo, doble clic bloqueado, respuestas tardías descartadas por `peticion`, cancelación al reiniciar o salir, prioridad del aviso, recomendaciones actualizadas tras el feedback y selección limpia cuando la pregunta repite su ID.
- **Pruebas:** `HttpGateway.test.tsx` con 20 pruebas: contrato de `iniciar` y `responder`, continuidad de sesión, rechazo de respuestas a otra pregunta, demo P01, coordinación de tiempos, sin importaciones de fixtures ni respaldo, 409 con bloqueo, 4 casos de `incierto`, 422, 404 y 429, doble envío, feedback con el mismo ID, paneles de desincronización e incierto sin «Reintentar», aviso real y error de conexión.
- **Lotes afectados:** `shared/api` 53/53, `orientation` 150/150 y `perfil` 30/30. `api:check` sin diferencias; typecheck, lint, build, `npm ls --all` y `git diff --check` correctos. No se repitió la suite completa.
- **Bundle:** `index` sigue en 495,82 kB y `OrientationPage` pasa de 32,28 a 32,87 kB. El laboratorio y el cliente no aparecen en `dist`.
- **Integración controlada con FastAPI** (`127.0.0.1:8000`, 4 POST, prueba temporal eliminada):
  - Sesión nueva → `S0_aviso`; respuesta → misma sesión, `S1_descripcion`.
  - Perfil demo P01 → `ready` S5 con 3 recomendaciones válidas, presupuesto 800 y `S6_feedback`.
  - Feedback «continuar» → S7.
- No se activó producción ni se tocó el backend, las dependencias o la UI pública.

### Validación manual de 04.4.5
- El usuario aprobó **8 de 8** comprobaciones manuales, sin observaciones: (1) conexión con FastAPI, (2) nueva sesión vocacional, (3) interacciones vocacionales, (4) recomendaciones y perfil, (5) feedback, (6) reinicio de sesión, (7) consola y solicitudes HTTP y (8) backend desconectado. Es una evidencia manual, independiente de las pruebas automatizadas.
- **04.4.5 completada.** 04.4 avanza con **cinco de ocho subfases aprobadas** (04.4.1–04.4.5).

### Validación integral del checkpoint 04.4.1–04.4.5 · 02/12/2026
- **Suite completa del frontend** en una sola ejecución (`vitest run --maxWorkers=1`): **25 archivos y 345 pruebas aprobadas**, sin fallos ni caídas de workers. Coincide con la estimación de 345.
- `npm run api:check` sin diferencias. Typecheck de la app y de node, lint, build, `npm ls --all` y `git diff --check` correctos.
- **Bundles:**

  | Chunk | Tamaño (gzip) | Carga |
  |---|---|---|
  | `index` | 495,82 kB (162,12) | Inicial |
  | `OrientationPage` | 32,87 kB (10,25) | Diferida |
  | `ResultadosPanel` | 21,21 kB | Diferida |
  | `PerfilPanel` | 12,79 kB | Diferida |
  | Recharts (`CartesianChart`) | 353,91 kB (103,01) | Diferida |
  | `PresupuestoChart` | 25,58 kB | Diferida |
  | `NotasChart` | 15,43 kB | Diferida |
  | `SwipeDeck` | 5,30 kB | Diferida |

- El laboratorio `#/dev/orientacion-real` y el cliente HTTP no aparecen en `dist`, comprobado buscando sus textos y rutas: no forman parte del recorrido productivo. El **recorrido público sigue deshabilitado**: `gatewayProduccion()` devuelve `null` y el laboratorio solo existe en desarrollo.

## Reanudación y restauración 04.4.6.1–04.4.6.2 · 02/12/2026
- **Subdivisión de 04.4.6:** .1 reanudación con código y .2 restauración del estado (implementadas); .3 recuperación ante 409 y envíos inciertos y .4 idempotencia, historial y texto adicional (pendientes de coordinación contractual). Detalle en `orientation.md` §18.
- **Archivos nuevos:** `ui/CodigoRetornoPanel.tsx`, `ui/RetomarForm.tsx`, `model/retorno.ts` y `Reanudacion.test.tsx`.
- **Archivos modificados:**
  - `gateway/httpGateway.ts`: opción `inicioRetomar`, el patrón del código, traducción de los errores de `resume` y `codigoRetorno` en el turno.
  - `gateway/OrientationGateway.ts`: añade `codigo_no_encontrado` y `reanudacion_incierta`.
  - `model/vista.ts`: añade `codigoRetorno`.
  - `ui/EstadoPaneles.tsx`: validación en fase de error, «Volver» y textos.
  - `OrientationPage.tsx`: panel del código y `onSalir` en el panel de error.
  - `dev/DevOrientacionRealPage.tsx`: sección «Retomar con código».
  - `orientation.md` §18 y `plan-frontend.md`.
- **Contrato confirmado:** el código sigue `^[A-HJ-NP-Z2-9]{6}$`; la solicitud es `{ codigo_retorno }` y la respuesta, un `TurnoRespuesta`. El 404 no distingue inexistente de vencido. Reanudar **no es de solo lectura** (prepara el retorno, puede pasar a dilemas de familia y guarda una versión nueva; un conflicto devuelve 409). No hay contradicciones que bloqueen.
- **Pruebas:** `Reanudacion.test.tsx` con 27 pruebas: validación del código, formulario (etiqueta, error, Enter, envío único), serialización, restauración de sesión, pregunta, perfil, resultados y código, continuidad con el `session_id` reanudado, formato inválido sin envío, 404 sin exponer el código, 4 casos inciertos con un único intento, 429, ninguna conversación ni declaración inventada, copia correcta y fallida, prioridad del aviso, 404 con «Volver», reintento manual y cancelación al desmontar.
- **Lotes afectados:** `shared/api` 53/53, `orientation` 177/177 y `perfil` 30/30. `api:check`, typecheck, lint, build, `npm ls --all` y `git diff --check` correctos. La suite acumulada estimada es de 372 pruebas (345 + 27), sin ejecución integral en este bloque.
- **Bundle:** `index` pasa de 495,82 a 495,83 kB y `OrientationPage` de 32,87 a 35,31 kB (incluye el panel del código, que forma parte de la experiencia real). El laboratorio, el formulario y la llamada a `resume` no aparecen en `dist`.
- **Integración controlada con FastAPI** (9 solicitudes, prueba temporal eliminada): el perfil demo P01 llega a `S7_compartir`, donde «después» genera un código real. Al retomar con él se conserva el **mismo `session_id`**, `ready` S7, 3 recomendaciones, presupuesto 800 y el mismo código, y se continúa con `S7_familia_gusto_vs_facilidad` (dilemas de familia, 04.4.7). Un código inexistente devuelve `codigo_no_encontrado`.
- **Verificación de reanudación repetida** (9 solicitudes en vivo y lectura del backend): las respuestas fueron idénticas, pero es comportamiento **observado**, no idempotencia contractual. Cada `resume` extiende el vencimiento, sube la versión, reinicia la hora de envío de la pregunta y consume el límite por IP. **Riesgo:** tras un avance familiar parcial, reanudar repite dilemas ya respondidos, así que hay que preservar el progreso familiar desde el backend (04.4.6.4 y 04.4.7). Debe resolverse **antes de activar públicamente** la reanudación familiar. El reintento sigue siendo solo manual y solo en el laboratorio. Detalle en `orientation.md` §18.
- **Pendiente de validación manual.** Sin commit, push ni merge; producción desactivada.

## Perfil real y Modo Familia MVP 04.4.7 / 07 · 02/12/2026
- **Código de retorno:** el backend lo emite (comprobado en vivo), pero el panel quedaba **debajo** de las tarjetas y del bloque de retos. Ahora va arriba, en cuanto llega. Solo se emite con «después» en `S7_compartir`, «guardar código» en S8, una pausa por riesgo o el modo `familia_diferida`.
- **Perfil real:** fluye por `updated_profile` → adaptador → `TurnoVista.perfil` → «Tu perfil», sin cambios adicionales.
- **Modo Familia (MVP):**
  - Tercera pestaña «Para tu familia» (`FamiliaPanel`) con `family_comparison_note` y, por alternativa, duración, inversión estimada, estado económico, requisitos, salidas laborales y consejo recibidos. No se redacta ni se calcula nada.
  - `TurnoVista.notaFamilia` la llena el gateway.
  - Transición «Turno de la familia» mientras llega un dilema `S7_familia_*`, que el backend decide.
  - Cierre «¡Terminaste tu orientación!» cuando el backend termina sin pregunta.
- No se corrige desde React el reinicio del progreso familiar parcial: sigue pendiente del backend (04.4.6.4 y 04.4.7).
- **Pruebas:** `Familia.test.tsx` (7). Los archivos de orientación pasan uno por uno: Familia 7, PerfilEnOrientacion 10, RetosEnResultados 10, Reanudacion 27, OrientationController 19 y HttpGateway 20. En la ejecución conjunta, el equipo tenía unos 0,9 GB libres y hubo timeouts del entorno.
  - Se dio a las pruebas de integración del Modo Familia 20 s de margen y 5 s a una espera diferida.
  - Typecheck, lint, build y `git diff --check` correctos.
- **Bundle:** `index` 495,84 kB. `OrientationPage` pasa de 35,31 a 56,67 kB, porque el panel familiar incluye las cabeceras de carrera; candidato a carga diferida. El laboratorio no aparece en `dist`.
- **Código de retorno (corrección validada con E2E en Edge):** prueba real en Edge sin interfaz mediante DevTools Protocol, contra Vite y FastAPI. Se emite al elegir «Sí, después (te doy un código)» en `S7_compartir`: FastAPI lo devuelve y el adaptador, el controlador y el panel lo conservan. **Causa:** el panel quedaba fuera de la vista (y = 1.320 px en una página de 6.778 px) porque el foco iba a la pregunta siguiente. **Corrección:** al llegar un código nuevo, el panel se desplaza al centro y recibe el foco. En el E2E queda dentro de la vista y con el foco, sin errores de consola. Es una validación automatizada en navegador real, **no una validación manual del usuario**.
- El recorrido público sigue desactivado.

## Integración del explorador de recomendaciones (fase 06) · 02/12/2026
- Se incorporó por cherry-pick el commit de Codex `eabc8cb` (8 archivos de `features/carreras`), sin conflictos, como `ca533d8`.
- **Integración:** `ResultadosPanel` carga `RecomendacionesExplorador` de forma diferida, con Suspense, siguiendo su README. Se conservan la integridad de resultados, los avisos, NEXI Challenges, el perfil, la pestaña familiar, el código de retorno, el foco y los estados de bloqueo. Las tres pruebas de integración pasan a buscar los nombres de carrera como `h4`, el nivel que usa el explorador.
- **Pruebas por archivo:** Carreras 16, RetosEnResultados 10, PerfilEnOrientacion 10, HttpGateway 20, Familia 7, Reanudacion 27, Recommendations 14 y ResultadosEspeciales 21: **125/125**. Typecheck, lint, build y `git diff --check` correctos.
- **Bundle:** `index` pasa de 495,84 a 497,48 kB y el explorador queda en un chunk diferido de 61,10 kB.
- **E2E en Edge real con P01** (DevTools Protocol): tres carreras reales, detalle abierto con datos del backend y comparación de tres (4 columnas y 8 filas), sin errores de consola.
- **Limitación:** el cierre con Escape no se pudo confirmar en el navegador sin interfaz porque el foco no queda dentro del diálogo en esa ventana. Está cubierto por las pruebas de Codex y queda para la revisión manual.

## Cierre de integración y activación pública · 02/12/2026

- **Contrato (backend 6f275ba):** el 409 `pregunta_desfasada` trae `detalle.turno`, que el OpenAPI no describe (ni el servido ni el versionado). Se trata como extensión explícita y validada, y la discrepancia está documentada en `frontend/contracts/README.md`. La resincronización ocurre solo con el turno íntegro de la misma sesión y sin historial inventado. El POST incierto sigue sin reintentarse. Se probó con un 409 real del backend local (S1_descripcion).
- **Texto libre:** se usa `message` solo con `texto_corto` y `respuesta` en las demás preguntas. Omitir solo es posible si la pregunta lo permite (ya lo cumplía el adaptador).
- **Activación:** `gatewayProduccion()` crea el HttpGateway real con `VITE_API_BASE_URL`. Si falta o no es válida, el CTA final queda deshabilitado.
  - Recorrido: Landing → Onboarding (solo «Solo yo») → S0_aviso real.
  - Disponibles: recomendaciones, explorador, detalle, comparador, perfil con gráficos, Modo Familia y NEXI Challenges (ya no solo en desarrollo).
  - Reiniciar con Salir → Landing crea una sesión anónima nueva. Si el backend está caído se muestra «No pudimos conectar», sin fixtures.
  - Los laboratorios y perfiles ficticios siguen solo en desarrollo; se verificó que el build no los incluye.
- **Retomar con código no se ofrece en público:** el panel se sustituye por «Retomar más tarde aún no está disponible». Como el backend incluye el código también en `agent_message`, el gateway público lo retira de ese texto.
- **DetalleCarrera:** E2E en un navegador real con teclado.
  - Al abrir con Enter, el foco entra en el diálogo.
  - Tab y Shift+Tab quedan contenidos.
  - Escape cierra y el foco vuelve al disparador.
  - No hizo falta corregir código: el fallo previo venía del headless sin emulación de foco.
- **E2E público (build de producción + backend real, Edge headless):** 16 turnos hasta 3 recomendaciones reales, con 0 errores de consola. El backend solo admite CORS desde `localhost:5173`, así que el E2E usó una instancia de prueba con la seguridad web desactivada.

## NEXI Challenges en la orientación (`S3_reto`) y onboarding simplificado · 02/12/2026

- La etapa `S3_reto` reutiliza los retos y sus reflexiones; el mapeo solo usa lo declarado (ver `docs/features/challenges.md`). Se envía una única respuesta por el controlador existente, y omitir envía `codigos: []`.
- El onboarding muestra solo «Solo yo» y avisa de que la familia acompaña después con el resumen familiar. El contrato interno `EXPERIENCIAS` no cambia.
- El mapa de autoconocimiento muestra las elecciones aceptadas de `S3_reto` con la procedencia «De tus retos».
- **Mapeo aprobado:** disfrute ≥ 4 o «repetiría: sí» funciona como criterio de preferencia declarada, no como evaluación psicométrica. El valor del disfrute nunca se envía. Solo viajan códigos, y cada código del reto entra como un gusto declarado con las etiquetas fijas del banco. No hay pesos derivados del disfrute.
- **E2E real (FastAPI `cc58df5`, servidor de desarrollo en `localhost:5173`, Edge headless con la seguridad web activa, 41 peticiones `/turn`, todas 200):**
  - **Onboarding:** muestra solo «Solo yo» y la nota familiar.
  - **Ruta completa:** S0 → S1 → S2 → S3 (… S3_preocupacion → **S3_reto**) → 3 dilemas S4 → S6_feedback → 3 recomendaciones.
  - **Reto y envío:** se jugó «Tu primer emprendimiento» con la reflexión Mucho + Crear + Decidir. La revisión mostró `emprende_primer`, `crear` y `decidir`; se desmarcó `decidir`. Un triple clic produjo un solo POST, `{pregunta_id:'S3_reto', codigos:['emprende_primer','crear']}`.
  - **Interfaz posterior:**
    - El mapa muestra «De tus retos».
    - El detalle, el comparador (3 columnas) y Modo Familia funcionan.
    - Bajo los resultados aparece «Vuelve a jugar» con su aclaración.
  - **Otras rutas:**
    - Omitir envía `codigos: []` y la sesión termina en 3 recomendaciones.
    - La ruta corta (S2 «Ahora no…») no incluye `S3_reto` y termina en 3 recomendaciones.
  - **Consola:** sin errores de CORS ni de la aplicación. Solo hubo un 404 de `/favicon.ico` (`index.html` no declara icono; es previo) y avisos de Recharts por gráficos montados en pestañas ocultas.
- **Consumo en el motor (experimento controlado por API, mismas respuestas):**
  - Con `['emprende_primer','crear']`, `updated_profile.intereses` pasa de `[]` a `[creatividad, emprender, negocios]` y las recomendaciones son Gastronomía, Administración de Empresas e Ingeniería Industrial.
  - Con `[]` son Desarrollo de Software, Redes y Computación en la Nube e Ingeniería de Sistemas.
  - En el backend, `flujo.py` suma `efectos.etiquetas` a `perfil.etiquetas` y `motor.puntuar` las usa vía `afinidad`.
  - **Limitación del backend:** `updated_profile.intereses` se trunca a 10 etiquetas ordenadas, así que con perfiles ricos las nuevas pueden no verse aunque sí puntúen.

## NEXI Challenges inmersivo (QA-02) · 02/12/2026

- **Experiencia:** `RetosInmersivos` (`frontend/src/features/juegos/ui/`) es un diálogo HeroUI a pantalla completa (`size="full"`). No usa ruta propia ni la API Fullscreen. Reutiliza `ChallengesHub` y los tres retos, y lo abren la etapa `S3_reto` y «Vuelve a jugar» bajo los resultados.
- **En el chat:** queda una invitación compacta con un botón destacado. «Lo que compartiremos», la revisión, «Enviar» y «Saltar» siguen dentro de la orientación.
- **Cerrar:** con «Volver a…» o con Escape. Cerrar no envía respuestas, no omite la pregunta y no avanza el flujo.
- **Resultados:** viven en `RetosPregunta`, así que cerrar y reabrir conserva las reflexiones y los retos probados («Ya probaste N»). Un reto a medio jugar se reinicia al reabrir.
- **Accesibilidad:** React Aria gestiona el foco inicial (el título del selector), el foco contenido, el bloqueo del scroll de fondo y el retorno del foco al botón que abrió el diálogo.
- **Escape en «Diseña tu espacio»:** con un mueble elegido, Escape solo cancela la selección (`stopPropagation`). Es el único cambio dentro de un reto.
- **Tarjetas por fila:** 1 en móvil, 2 en tablet (`sm`) y 3 en escritorio (`lg`), sin desbordamiento horizontal. Se usan los temas y tokens existentes.
- **Validación:**
  - Manual QA-02: 11/11.
  - E2E con FastAPI real a 1280, 820 y 390 px, en claro y oscuro: 0 peticiones al cerrar y un solo envío de `S3_reto`.

## Ilustraciones de carreras y cierre del frontend · 02/12/2026

- **Cobertura definitiva: 21 de 40.**
  - Disponibles: C01–C15, C27–C31 y C34.
  - 19 carreras usan el fallback por área: C16–C26, C32, C33 y C35–C40.
  - Se integraron 15 ilustraciones del lote del equipo: 1 353 KB a 1200 × 670, sin recorte adicional y con carga diferida.
  - Las fotografías de stock y las asociaciones incorrectas se excluyeron (ver `docs/features/carrera-assets.md`). No se generarán más imágenes.
- **Validación visual con FastAPI real, recorrido público por la ruta corta:**
  - Tarjeta y detalle de C34 «Enfermería Técnica» con ilustración nueva, y de C38 «Logística y Operaciones» con fallback.
  - En temas claro y oscuro, sin imágenes rotas y con 0 errores de consola.
  - La galería del laboratorio carga 21/21.
- **Pruebas:**
  - Suite completa, un archivo por invocación con `--maxWorkers=1`: **424/424 en 30 archivos**.
  - `CarreraImagen.test.tsx` se actualizó a la cobertura 21/40, con C16 como ejemplo de carrera pendiente.
  - `RetosEnResultados.test.tsx` pasó 10/10 en tres corridas consecutivas.
- **Estáticas:** typecheck, lint, `api:check`, build y `git diff --check` pasan.
- **Limitaciones definitivas:**
  - 19 carreras sin ilustración; usan el fallback.
  - La procedencia de las ilustraciones (herramienta, fecha y términos) queda pendiente del equipo en `frontend/public/licenses/carreras-ilustraciones.md`.
  - 404 de `/favicon.ico`.
  - Avisos de Recharts por gráficos montados en pestañas ocultas.
  - Un reto a medio jugar se reinicia si se cierra el diálogo.
  - El backend trunca `updated_profile.intereses` a 10.
  - Retomar con código sigue deshabilitado en el recorrido público.
  - La suite completa en un solo proceso no es viable con la memoria disponible; se ejecuta por archivo.

## Mejora de UX en S6 (feedback) · 02/12/2026

Rama `fix/s6-feedback-ux`, sobre `bee99d6`. Sin cambios de backend, OpenAPI, payloads ni dependencias.

- **Explicación dentro de la tarjeta:** tras un feedback aceptado (`EXITO`) que sigue en S6 e incorpora carreras, el reducer guarda `novedadS6 = { mensaje: agent_message, nuevas }`. `FeedbackCards` muestra ese texto real en un aviso `role="status"` («NEXI actualizó tus opciones»). El mensaje sigue en el historial; no hay desplazamiento al chat y el foco queda en el encabezado de la tarjeta.
- **Carreras nuevas:** se comparan los `career_id` del turno anterior y del nuevo (`carrerasDelTurno`). Solo las ausentes antes llevan «Nueva» (prop `badge` de `OptionCard`); un reordenamiento no marca nada. Sin etiquetas en la primera carga.
- **Vigencia:** la novedad se reemplaza en el siguiente `EXITO` (un feedback sin cambios la retira) y se borra al salir de S6. `FALLO` (red, 422, incierto) no la crea ni la modifica. El 409 con turno vigente conserva su recuperación y no genera novedad.
- **«Listo, sigamos» separado:** las opciones con `requiere_carrera = false` salen del grupo de motivos y se presentan como botón propio («¿Ya te convencen estas opciones?»), que envía el mismo payload de antes (`codigos: ['continuar']`, `career_id: null` y, si se escribió, el comentario opcional en `message`). El botón se dibuja con la prop `pie` de `QuestionFrame`, que reutiliza su envío (comentario incluido y bloqueado si el comentario no es válido). Si la metadata no confirma `requiere_carrera`, la opción sigue como motivo bloqueado, como antes.
- **Envíos duplicados:** además del guardia del reducer, la tarjeta ignora un segundo envío hasta que vuelve a estar habilitada.
- **Pruebas:** `FeedbackS6.test.tsx` (16): primera carga, reemplazo con `agent_message` real, «Nueva» solo en la incorporada, reordenamiento sin falsos positivos, feedback sin cambios, errores sin actualización, 409, salida de S6, continuar como acción aparte, doble clic y regresión del payload de «Listo, sigamos» con comentario y sin él. Se adaptaron 4 archivos que usaban «Listo, sigamos» como radio.
- **Corrección tras revisión:** la primera versión del botón no enviaba el comentario de «¿Quieres agregar algo?»; corregido y cubierto por las dos pruebas de regresión.
- **Validación final:** suite completa 440/440 en 31 archivos, archivo por archivo con `--maxWorkers=1`; typecheck, lint, `api:check` (sin diferencias), build y `git diff --check` en verde.
- **QA-04 (validación manual del equipo):** 13/13 aprobadas. Mejora S6 cerrada.
- **Límites:** la etiqueta «Nueva» se muestra en la tarjeta S6, no en las tarjetas del explorador de recomendaciones. Si el feedback no cambia las carreras, la explicación solo queda en el chat.

## Bloqueos y pendientes
- Contrato v0.2 aceptado por backend; revisión frontend pendiente, especialmente `swipe`.
- OpenAPI disponible en el backend según confirmación del usuario; queda revisar y exportar el contrato para 04.4, acordar el generador y conectar el adaptador tipado. No generar tipos manualmente.
- FODA, juegos y becas sujetos a datos y soporte confirmado del backend.
- Coordinar el sistema visual con UI/UX.
- Pendientes de fase 01 (no bloquean la fase 02):
  - Incorporar los siete WebP de NEXI y completar su registro de origen.
  - Consenso de KIPU LABS sobre la identidad de NEXI.
  - Revisión de los componentes en navegador real (ambos temas, móvil, teclado, lector de pantalla y movimiento reducido).
  - Optimización posterior del bundle (CSS de HeroUI ~490 kB; el aviso de chunk JS se resolvió en 02.1).
- Heredados de fase 02: conectar el CTA «Empezar a explorar» al onboarding (fase 03) y completar el registro de origen de las ilustraciones de NEXI (herramienta y términos).
- Fase 03: acordar con backend la repetición de `S0_aviso` (ver `docs/features/onboarding.md` §11).
- Fase 04: generador OpenAPI aprobado e incorporado en 04.4.2; siguen pendientes verificar la ruta de marcado de las Líneas 113 y 100 y el acuerdo contractual para NEXI Challenges (propuesta).

## Siguiente tarea
04.4.4: cliente HTTP y frontera de validación runtime, únicamente tras autorización. Los checkpoints 05.1–05.4 ya están publicados en 93e8986; 05.5 sigue fuera de esta intervención. Coordinar recuperación 409, reanudación, idempotencia y texto adicional antes de habilitar el recorrido real. Las 34 ilustraciones siguen como pendiente no bloqueante.

## Integración incremental 04.4.1–04.4.3 · 02/12/2026

- Inicio verificado en feat/fullstack-integration, HEAD 93e8986 y árbol limpio. Checkpoints 05.1–05.4 publicados; 243 pruebas previas y 35 validaciones manuales conservadas como evidencia histórica, no reejecutadas en su totalidad aquí.
- 04.4.1 completada según diagnóstico HTTP S0–S8 confirmado: backend d301f24, reglas y memoria; OpenAPI servido y versionado coinciden; sesión, continuidad, preguntas cerradas, perfil, questioning/ready, recomendaciones, feedback, retorno, reanudación y CORS comprobados. Backend 199/199, Ruff y pip check son validaciones independientes anteriores. No se verifican Gemini, OpenRouter ni Supabase.
- 04.4.2 completada: OpenAPI y seis ejemplos oficiales copiados sin cambios desde d301f24 a frontend/contracts/d301f24; igualdad byte a byte comprobada con Git. Tipos en src/shared/api/tipos.ts mediante openapi-typescript@7.4.4 exacto (peer TypeScript ^5.x, compatible con 5.9.3). Instalación estricta: 25 paquetes añadidos, cero vulnerabilidades reportadas. Lockfile: ninguna entrada preexistente modificada salvo metadatos raíz de la nueva dependencia.
- Generación/comprobación: npm run api:generate y npm run api:check. Proyección automática de patternProperties de notas por limitación comprobada de 7.4.4; no se editan tipos ni copia contractual. Defaults opcionales conservados. Procedimiento y reconciliación futura en frontend/contracts/README.md.
- 04.4.3 completada: adaptador puro de solicitudes, preguntas/opciones, requiere_carrera, swipe, notas, presupuesto (0/null), recomendaciones/procedencia, perfil y avisos. Conserva orden, permisos y límites; feedback se deriva del turno nuevo. No incluye demografía en PerfilVista ni inventa historial, fortalezas, prioridades o preocupaciones. Nota familiar/código de retorno quedan como metadatos sin consumo UI.
- Texto corto usa solo message; texto adicional con selección cerrada queda rechazado y pendiente de acuerdo. Solicitudes construidas con propiedades explícitas; sin reconstrucción de preguntas mediante fixtures.
- Sin cambios visuales, cliente HTTP, gateway real ni fallback de producción. Generador y ejemplos solo para desarrollo/pruebas; adaptador sin imports activos en la aplicación.
- Validación final: 60/60 pruebas en un lote de tres archivos con --maxWorkers=1: adaptador.test.ts (29 nuevas), ResultadosEspeciales.test.tsx y PerfilEnOrientacion.test.tsx. No se repitió la suite completa. Primera ejecución detectó una ruta de fixtures incorrecta y typecheck detectó la limitación del generador y ajustes de los tests; corregidos antes del lote final y build.
- npm run build aprobado (incluye typecheck); npm run lint aprobado; npm run api:check reproducible; npm ls --all --json sin problemas. Build: principal 495.82 kB, PerfilPanel 12.79 kB, iguales a los tamaños registrados en 05.4; CSS 501.87 kB. Tipos sin runtime y generador fuera del bundle.
- git diff --check aprobado; solo avisos de normalización LF/CRLF. Estado final limitado a documentación, dependencia/lockfile, copia contractual, generador, tipos y adaptadores/pruebas.
- Siguientes bloques: 04.4.4 cliente HTTP; 04.4.5 gateway; 04.4.6 recuperación/reanudación; 04.4.7 perfil/familia; 04.4.8 validación integral/activación.
- Pendientes con backend: 409 solo entrega ID de pregunta pendiente; idempotencia no garantizada; acordar recuperación/reanudación y texto adicional. La validación runtime de respuestas externas corresponde a 04.4.4: los tipos no validan JSON. Reconciliar documentación narrativa coordinadamente.
- 04.4 continúa abierta; datos reales del perfil condicionados a su integración. 05.5 fuera de alcance. Sin commit, push, merge ni cambios en backend/worktree independiente.
