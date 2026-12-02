# Fase 06 · Recomendaciones y comparador MVP

## Alcance

Explorar alternativas recibidas, consultar su detalle y comparar dos o tres. Se reutiliza `RecomendacionVista` y las ilustraciones existentes. Sin HTTP, nuevos contratos, datos de respaldo, rankings, persistencia ni cálculos económicos. El padre conserva la validación de `ready`, mínimo tres recomendaciones y prioridad de avisos.

## API pública

Exports de `@/features/carreras`:

- `RecomendacionesExplorador({ recomendaciones: readonly RecomendacionVista[], disabled?: boolean })`: composición completa con tarjetas resumidas, detalles y selección/comparación. Export default también disponible desde `RecomendacionesExplorador.tsx` para carga diferida.
- `DetalleCarrera({ carrera: RecomendacionVista, disabled?: boolean })`: botón y modal HeroUI; Escape, foco contenido y retorno al disparador gestionados por React Aria.
- `ComparadorCarreras({ carreras: readonly RecomendacionVista[], onQuitar: (id: string) => void, disabled?: boolean })`: tabla controlada para dos o tres IDs únicos. En composición, quitar devuelve el foco a la casilla correspondiente.
- Tipos de props exportados para las tres composiciones.

Selección solo en memoria. Al cambiar los IDs o su orden se reinicia para no arrastrar carreras de un turno anterior. Con los mismos IDs, los valores mostrados se actualizan desde las props. No se ordenan por puntuación ni costo. Si cambia la sesión pero se mantienen los mismos IDs, el padre debe desmontar o cambiar la `key` del explorador.

## Integración exacta (pendiente, archivo reservado a Claude)

En `features/orientation/ui/ResultadosPanel.tsx`, conservar el control de integridad, el encabezado y el bloque de Challenges. Quitar el import de `RecommendationCard` y añadir a nivel de módulo:

```tsx
const RecomendacionesExplorador = lazy(
  () => import('@/features/carreras/RecomendacionesExplorador'),
)
```

El archivo ya importa `lazy` y `Suspense`. Sustituir únicamente el `div` que hace `recomendaciones!.map(...)` por:

```tsx
<Suspense fallback={<p role="status">Preparando tus alternativas…</p>}>
  <RecomendacionesExplorador
    recomendaciones={recomendaciones!}
    disabled={disabled}
  />
</Suspense>
```

No colocar este componente fuera de la rama de resultados válidos ni detrás de un aviso de seguridad activo. El comparador acepta dos alternativas seleccionadas, lo que no reduce el mínimo de tres recomendaciones del backend. No conectar la selección al gateway: solo es exploración local.

## Validación y límites

Pruebas focalizadas en `Carreras.test.tsx`: detalle, faltantes, teclado/foco, selección de dos/tres, eliminación, actualización de alternativas, montos exactos, duplicados, estados vacíos, disabled y axe en ambos temas. jsdom no valida renderizado ni contraste visual; revisar manualmente los puntos siguientes antes de demo.

- Claro/oscuro a 360 px y escritorio, textos largos y zoom 200 %.
- Apertura/cierre del modal, Escape, Tab/Shift+Tab y regreso de foco.
- Comparación con dos/tres columnas; desplazamiento horizontal táctil y con teclado.
- Quitar hasta quedar una selección; anuncio del contador y foco en casilla.
- Preferencia de movimiento reducido; sin animaciones de entrada.
- Costos parciales/cero, origen y mensaje de valores referenciales visibles.

La tabla se desplaza dentro de su contenedor en móvil. No convierte importes parciales en rangos completos ni costos totales. La procedencia desconocida se muestra tal como llega. Los datos incompletos se identifican, sin inventar información profesional. El MVP no incorpora rutas nuevas.

## Resultados ejecutados

- `npm ci`: correcto, 344 paquetes instalados y cero vulnerabilidades reportadas; sin cambios en manifiesto ni lockfile. Tardó 14 minutos con poca memoria disponible. Una comprobación anticipada de tipos se interrumpió para serializar las validaciones.
- `node node_modules/vitest/vitest.mjs run src/features/carreras/Carreras.test.tsx --maxWorkers=1`: **16/16 aprobadas**. JSDOM emitió avisos de Canvas no implementado; axe sin infracciones estructurales, con contraste desactivado en JSDOM.
- `npm run typecheck`, `npm run lint` y `npm run build`: aprobados. La feature sigue sin conectarse a la aplicación; el build de producción no acredita su integración en resultados.
- `node scripts/check-contrast.mjs`: **54 pares AA aprobados** para los tokens declarados (mínimo de texto claro 4.59:1, oscuro 5.30:1). No sustituye la revisión visual del modal y la tabla en navegador.
- Sin suite completa ni validación visual manual declarada. La integración del bloque anterior y el checklist visual siguen pendientes.
