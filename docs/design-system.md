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

Revisar manualmente ambos temas, recarga/persistencia, teclado, zoom, móvil y movimiento reducido. La validación manual de fase 00 no se extiende automáticamente a este catálogo nuevo. Fase 01 permanece en curso; assets NEXI y revisión manual pendientes.

## Fuentes y referencias
- [HeroUI: temas](https://heroui.com/en/docs/react/getting-started/theming), contrastado con documentación y CSS del paquete instalado 3.2.8.
- [Tailwind 4: variables](https://tailwindcss.com/docs/theme).
- [WCAG: contraste mínimo](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum).
- [Fontsource: Plus Jakarta Sans](https://fontsource.org/fonts/plus-jakarta-sans/about); licencias originales incluidas para ambas familias.
- [Plan frontend](plan-frontend.md) y [progreso](frontend-progress.md).
