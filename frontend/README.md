# frontend · NEXORA AI

Aplicación que usan los estudiantes y las familias. Consume la API de `backend/`.

> El diseño y la creatividad de la interfaz los lleva el equipo de UI/UX (ver ramas en el README raíz). Esta carpeta define la estructura y el contrato con el backend.

## Qué consume
Contrato de API v0.2 aceptado por backend y pendiente de revisión frontend, especialmente `swipe`, en [`docs/api-contract.md`](../docs/api-contract.md).

## Vistas principales
- **Estudiante:** conversa con NEXI y explora sus 3+ opciones en lenguaje claro.
- **Modo Familia:** comparación de inversión mensual, duración, requisitos y salidas laborales sobre la misma sesión anónima.
- **Demo:** selector de los 10 perfiles ficticios (`P01`–`P10`).

## Organización por features
```
src/
├── features/
│   ├── chat-nexi/
│   ├── swipe/
│   ├── juegos/
│   ├── foda/
│   ├── carreras/
│   ├── becas/
│   └── familia/
└── shared/        # UI común, hooks, cliente de la API
```

## Stack
React, TypeScript, Vite, Tailwind CSS, HeroUI, React Bits, Motion, Lucide React y Recharts. HeroUI para componentes principales; React Bits y Motion para interacciones diferenciadoras; Recharts para visualizar el perfil. Versiones fijadas y requisitos comprobados en la fase 00.3; véase la tabla técnica inferior. Véase [ADR 0006](../docs/adr/0006-stack-frontend.md).

## Variables de entorno
Todo lo que empiece con `VITE_` queda en el bundle y es público. **Nunca** poner aquí claves de IA: esas viven solo en `backend/`.

## Documentación compartida
- [Especificación maestra](../docs/spec-master.md), [plan frontend](../docs/plan-frontend.md) y [progreso](../docs/frontend-progress.md).
- [Instrucciones operativas](../AGENTS.md) para Codex y Claude Code.
- Falta exportar `docs/openapi.json` para generar tipos; no definirlos manualmente.

## Desarrollo local · fase 00.3

Requisitos: Node.js 22.13+ en la línea 22, o 24+; ver `engines`. Entorno comprobado: Node 22.23.2 y npm 11.17.0.

Desde `frontend/`:

```sh
npm ci
npm run dev
npm run typecheck
npm run build
npm run lint
npm ls --all
npm run preview
```

Desarrollo: http://127.0.0.1:5173. El puerto es estricto para evitar cambios silenciosos. `preview` sirve el build para comprobación local, no es un servidor de producción.

Se conserva la estructura de features; `src/main.tsx` compone React y la preferencia de movimiento reducido, `src/App.tsx` contiene exclusivamente una pantalla de prueba y `src/styles.css` importa Tailwind antes de HeroUI. HeroUI 3 no requiere provider. Alias `@/` → `src/` en Vite y TypeScript. ESLint usa configuración plana; `build` verifica tipos antes de compilar.

La pantalla usa Button de HeroUI, clases Tailwind, entrada Motion e iconos Lucide. El botón cambia un estado local anunciado mediante `role="status"`; no persiste ni envía datos. No es la landing definitiva.

### Versiones fijadas

| Dependencia | Versión |
|---|---|
| React / React DOM | 19.3.1 |
| TypeScript | 5.9.3 |
| Vite / plugin React | 8.4.0 / 6.3.0 |
| Tailwind CSS / plugin Vite | 4.3.5 |
| HeroUI React / estilos | 3.2.8 |
| Motion | 14.14.0 |
| Lucide React | 1.84.0 |
| Recharts / react-is | 3.10.1 / 19.3.1 (fase 05.3) |
| ESLint / typescript-eslint | 10.16.0 / 8.74.0 |

Versiones directas exactas en `package.json`; resolución completa en `package-lock.json`. Se consultaron `engines`, `peerDependencies` y metadatos opcionales con `npm view` antes de instalar. HeroUI requiere React 19+ y Tailwind 4+; npm resuelve sus peers React Aria. TypeScript 5.9.3 satisface el rango `>=4.8.4 <6.1.0` de typescript-eslint, a diferencia de TypeScript 7. No se activan los peers opcionales del compilador React de Vite ni Remix de Motion.

React Bits se incorporará selectivamente por componente cuando exista una necesidad de interacción: revisar fuente oficial, licencia, dependencias, accesibilidad y movimiento reducido antes de copiar código; evitar duplicaciones con Motion. No se instala un paquete genérico. Recharts se instaló en 05.3 (3.10.1, publicado hace más de dos semanas; la serie 3.11 no cumplía esa antigüedad) junto con su peer `react-is@19.3.1`, alineado con React, sin `--force` ni `--legacy-peer-deps`. Se carga solo en chunks diferidos del perfil.

`.env.example` solo incluye la URL pública prevista para la futura API; no hace falta copiarlo para esta pantalla. No añadir claves a `VITE_*`. La exclusión raíz cubre `node_modules/`, `dist/` y archivos `.env*`, salvo `.env.example`; la exclusión local cubre caché TypeScript.

Referencias comprobadas: [HeroUI](https://heroui.com/en/docs/react/getting-started/quick-start), [HeroUI con Vite](https://heroui.com/en/docs/react/getting-started/frameworks), [Vite](https://vite.dev/guide/). La integración sigue pendiente según el registro de progreso.

## Tipos y adaptadores de integración 04.4

`npm run api:generate` genera tipos con `openapi-typescript@7.4.4`; `npm run api:check` comprueba reproducibilidad sin escribir. Fuente provisional fijada al backend `d301f24`, detalles y límites en [contracts/README.md](contracts/README.md). Los adaptadores puros aún no conectan el gateway de producción.
