# Design System · NEXORA AI

## Estado y dirección
Fundamentos 01.2. Identidad **Human-Centered Premium**: juvenil y humana, con composición minimalista premium. Espacio generoso, lenguaje directo, violeta para acciones y durazno para cercanía. El catálogo es una herramienta temporal de revisión, no la Landing Page.

NEXI será un personaje ilustrado; assets definitivos pendientes. No se crea una mascota provisional ni se presenta un icono como versión final.

## Paleta por tema
Los valores pedidos se conservan como variables `--nx-*` en `frontend/src/styles.css`.

| Token | Claro | Oscuro |
|---|---|---|
| primary | #6D28D9 | #A78BFA |
| secondary | #C4B5FD | #4C3575 |
| Accent | #FED7AA | #FDBA74 |
| background | #FAF9F6 | #121118 |
| surface | #FFFFFF | #1E1B29 |
| foreground | #18181B | #F5F3FF |
| muted | #71717A | #A1A1AA |
| border | #E4E4E7 | #353140 |
| success | #15803D | #4ADE80 |
| warning | #B45309 | #FBBF24 |
| danger | #B91C1C | #F87171 |
| info | #1D4ED8 | #93C5FD |

## Semántica y contraste
HeroUI 3 llama `--accent` al color principal de acción: se vincula a `--nx-primary`. El Accent durazno del producto usa `--nx-brand-accent` y utilidades `bg-brand-accent` / `text-brand-accent-foreground`. No confundir ambos significados.

Tailwind 4 recibe colores dependientes del tema mediante `@theme inline`; HeroUI consume las variables CSS reales `--background`, `--surface`, `--accent`, `--default`, `--focus` y sus foreground/hover. Las clases BEM de Button ajustan radio, tamaño táctil, duración y borde de contorno. No se usa un provider ni una configuración de Tailwind 3.

| Token adicional | Claro | Oscuro |
|---|---|---|
| primary-foreground | #FFFFFF | #18181B |
| secondary-foreground | #18181B | #F5F3FF |
| brand-accent-foreground | #18181B | #18181B |
| status-foreground | #FFFFFF | #18181B |
| border-strong | #71717A | #A1A1AA |
| primary-hover | #5B21B6 | #BCA6FC |
| secondary-hover | #B9A5F5 | #5B4089 |
| danger-hover | #991B1B | #FCA5A5 |

`Border` es decorativo: no identifica por sí solo campos o controles. Estos usan `border-strong`; foco violeta con separación de 4 px. El durazno lleva texto oscuro incluso en tema oscuro. Los estados incluyen etiquetas, no solo color. El botón deshabilitado está exento de contraste mínimo y no es interactivo.

Prueba reproducible: `node scripts/check-contrast.mjs` desde frontend. Calcula luminancia sRGB con la fórmula WCAG y comprueba 40 pares, incluidos texto en superficie/fondo, botones normales y hover, estados, contorno y foco. Texto normal ≥4,5:1; controles/foco ≥3:1. Mínimos obtenidos: **4,59:1 claro**, **6,20:1 oscuro**. Esto valida las combinaciones declaradas, no certifica toda la interfaz ni sustituye una revisión de teclado/lector de pantalla.

## Tipografía
- Títulos: Plus Jakarta Sans Variable, pesos 600–700.
- Contenido: Inter Variable, pesos 400–600; base 16 px, interlineado cómodo.
- Fontsource Variable 5.3.0 para ambas; archivos WOFF2 latinos servidos localmente por Vite, `font-display: swap`, sin peticiones a Google Fonts.
- Licencias SIL OFL 1.1 y atribuciones originales distribuidas en `frontend/public/licenses/`.
- El subconjunto latino cubre español; ampliar cobertura antes de incorporar otros idiomas.

## Escala y movimiento
Base de espaciado 4 px (`--spacing: .25rem`). Radios Tailwind sm/md/lg/xl: 8/12/16/24 px; Button 12 px. Superficies con sombra suave adaptada al tema.

Duraciones fast/normal/slow: 150/250/400 ms; estados de color, interacción y entrada respectivamente. `prefers-reduced-motion` desactiva transiciones, animación de entrada y escala de botones. MotionConfig mantiene `reducedMotion="user"` para componentes Motion futuros.

## Tema y privacidad
Claro predeterminado, independiente de la preferencia oscura del sistema. El selector nativo etiquetado «Apariencia» ofrece Claro/Oscuro, teclado y foco visible. Actualiza `data-theme` y clases `light`/`dark` de html.

Solo se persiste `nexora-theme = light|dark` en localStorage, sin identificadores personales. `public/theme-init.js` aplica el tema antes del renderizado inicial. Valores desconocidos y almacenamiento inaccesible vuelven a claro; si falla guardar, el cambio sigue funcionando durante la sesión y se anuncia. No hay sincronización entre pestañas en este bloque.

## Catálogo y revisión
Colores etiquetados, muestras tipográficas, superficies, botones HeroUI y estados. Acciones de muestra locales anunciadas con `role="status"`. Enlace para saltar al contenido y controles de al menos 44 px.

Revisar manualmente ambos temas, recarga/persistencia, teclado, zoom, móvil y movimiento reducido. La validación manual de fase 00 no se extiende automáticamente a este catálogo nuevo. Fase 01 cerrada técnicamente en 01.4; assets NEXI y revisión manual siguen pendientes.

## Fuentes y referencias
- [HeroUI: temas](https://heroui.com/en/docs/react/getting-started/theming), contrastado con documentación y CSS del paquete instalado 3.2.8.
- [Tailwind 4: variables](https://tailwindcss.com/docs/theme).
- [WCAG: contraste mínimo](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum).
- [Fontsource: Plus Jakarta Sans](https://fontsource.org/fonts/plus-jakarta-sans/about); licencias originales incluidas para ambas familias.
- [Plan frontend](plan-frontend.md) y [progreso](frontend-progress.md).

## Componentes y microinteracciones · 01.3

### Composición y reutilización
Usar directamente Button, Card, TextField/Input/Label/Description/FieldError, Checkbox, RadioGroup/Radio y ProgressBar de HeroUI 3. No se crean wrappers que solo renombren sus props. Las composiciones de ejemplo están en `src/shared/catalog/ComponentCatalog.tsx`; no contienen lógica de producto.

Componentes propios en `src/shared/ui/`:
- `ConversationBubble`: emisor `nexi|user|system`, etiqueta visible y nombre accesible; apariencia diferenciada y contenido por children. El contenedor futuro decide si anuncia mensajes nuevos, evitando regiones live en cada burbuja.
- `OptionCard`: control nativo checkbox/radio, valor, etiqueta, descripción, checked/onChange, name y disabled. Checkbox es el valor predeterminado; para radios, el consumidor coordina nombre común y selección exclusiva. Tarjeta completa clicable, foco en grupo y estado reconocible sin depender solo del color.
- `ContentState`: carga, vacío y error. Error exige callback de reintento y admite isRetrying para impedir duplicados. Estados informativos con role=status; error con role=alert. No implementa peticiones ni temporizadores.
- `NexiAvatar`: seis estados tipados: bienvenida, conversación, análisis, descubrimiento, celebración y acompañamiento. `visual?: ReactNode` permite reemplazar la representación sin acoplar archivos a la lógica. La figura lleva leyenda accesible y el visual es decorativo.

### Dirección de NEXI
Criatura humanoide con inspiración andina: aprobada individualmente, pendiente de consenso de KIPU LABS. Los iconos actuales son placeholders de estado, no ilustraciones definitivas ni una interpretación cultural final. No se generan assets. La sustitución debe conservar la leyenda; ningún dato del dominio depende de una imagen.

### Integración de assets NEXI (provisional)
- Ubicación: `frontend/src/shared/assets/nexi/`, WebP con nombres sin tildes: `bienvenida`, `conversacion`, `analisis`, `descubrimiento`, `celebracion`, `acompanamiento` y `hero` (futura Landing Page).
- `nexi-assets.ts`: manifiesto tipado de los seis estados más `hero`; `import.meta.glob` solo incluye archivos existentes, y los ausentes quedan sin `src`.
- Prioridad en `NexiAvatar`: `visual` > imagen > icono Lucide; si la imagen falla al cargar, vuelve al icono.
- Imagen decorativa (`alt=""` dentro de un contenedor `aria-hidden`), caja fija de 80 px con `object-contain` y la animación existente con soporte de movimiento reducido.
- Vite añade hash pero no comprime: entregar WebP ya optimizados.
- Origen: ilustraciones generadas con IA, provisionales; registro en `frontend/public/licenses/nexi-ilustraciones.md` sin licencias supuestas.

### Movimiento, controles y temas
Motion anima entrada de burbujas/estados/avatar y selección de tarjetas (150/250 ms). Cada componente consulta useReducedMotion; con preferencia reducida no desplaza, escala ni desvanece. No hay bucles automáticos de Motion. Se conserva la protección CSS global y MotionConfig. React Bits no se incorpora: no aporta un comportamiento concreto que falte en este bloque.

Campos y áreas de checkbox/radio: mínimo 44 px; OptionCard mínimo 80 px. Borde de campos y estados hover/focus enlazados a tokens existentes, sin modificar la paleta. Progreso HeroUI mantiene etiqueta, valor accesible y porcentaje; la transición de ancho respeta movimiento reducido.

Catálogo responsivo con controles habilitados/deshabilitados, campo inválido, conversación por emisor, seis avatares, progreso y estados con reintento local. Cambiar el tema aplica a todos los ejemplos. No ingresar datos reales: texto de prueba solo vive en memoria del DOM, sin persistencia ni transmisión.

### Verificación 01.3
`npm test`: siete pruebas con Vitest, Testing Library, user-event y axe-core sobre jsdom. Cubren teclado en opción y radios, campo etiquetado/invalid, callback deshabilitado, reintento, progreso, sustitución visual y estructura accesible en ambos temas. Se simula prefers-reduced-motion; no se prueba animación visual real. Axe desactiva color-contrast porque jsdom no dispone de renderizado; contraste se comprueba aparte con `node scripts/check-contrast.mjs` (40 pares).

Lint, typecheck, build y diff-check correctos. Build avisa que el chunk principal supera 500 kB (518,83 kB, 167,79 kB gzip); no se ocultó el aviso. Revisar carga diferida al reemplazar el catálogo por pantallas reales. CSS 481,14 kB (45,59 kB gzip).

Pendiente revisión visual móvil/escritorio, lector de pantalla, foco y movimiento en navegador real; los tests no certifican accesibilidad integral.

**Estado 01.4:** fase 01 cerrada técnicamente. Pendientes: assets WebP de NEXI, consenso de KIPU LABS, revisión en navegador real y optimización del bundle.

## Landing Page (02.1)
- **Hero:** clase `.hero-gradient` con tokens `--nx-hero-lavender`, `--nx-hero-violet`, `--nx-hero-peach` y `--nx-hero-glow` en ambos temas. Texto `foreground` y acento `primary` comprobados sobre las tres paradas (AA). Los textos secundarios usan `foreground/80`.
- **NEXI en el Hero:** `HeroNexi` con caja fija 3:4 (480×640) que usa `nexiManifest.hero`. Sin tarjeta contenedora; si falta el asset o falla la carga, muestra un fallback decorativo (anillos y brújula). La imagen es decorativa y el mensaje lo da la burbuja de bienvenida.
- **Patrón andino:** `AndeanPattern` (rombos escalonados en SVG, `aria-hidden`, opacidad del 6 al 7 %).
- **Movimiento:** entrada escalonada, flotación de NEXI en bucle (6 s) y revelado al hacer scroll una sola vez. Con movimiento reducido no hay bucles ni desplazamientos.
- **CTA:** botones redondeados (`rounded-full`, 48 px). El principal queda deshabilitado con su explicación hasta que exista el onboarding.
- **Cabecera:** transparente y superpuesta al Hero. La navegación por anclas se oculta en móvil y `ThemeSelector compact` mantiene la etiqueta y el aviso para lectores de pantalla.
- **Catálogo:** solo en desarrollo, en `#catalogo`.
- **React Bits:** no incorporado; Motion cubre los efectos necesarios.
- **Assets reales (02.2):** las ilustraciones son cuadradas (1254 px, transparentes). El Hero usa una caja `aspect-square` de hasta 36 rem; la burbuja va sobre la imagen en móvil y abajo a la izquierda en escritorio, para no tapar el rostro. `NexiAvatar` carga sus imágenes de forma diferida. Optimizados en 02.2.1 como WebP con pérdida (q85, con transparencia): `hero` 1024 px (103,7 kB), `hero-mobile` 640 px (52,1 kB) servidos por `srcset/sizes`, y expresiones de 256 px (15–19 kB).
- **Pendiente:** revisión en navegador real de ambos temas, móvil, teclado y lector de pantalla.
