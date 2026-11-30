# Especificación · NEXI Challenges (propuesta, fase 04.6)

> **Estado:** **propuesta pendiente de backend.** Los miniretos no forman parte del contrato v0.2 ni del flujo S0–S8. Se pueden construir y ejecutar en local, pero **no influyen** en la orientación ni en las recomendaciones mientras no exista un acuerdo contractual. Relacionado con `features/orientation.md`.

## 1. Propósito y límites

- Ofrecer experiencias breves y opcionales para que el estudiante **pruebe tipos de tarea** (razonar, organizar el espacio y decidir con recursos) y **reflexione** sobre lo que disfrutó.
- **No son tests:** no miden aptitudes, no dan puntajes vocacionales, no clasifican y no se presentan como validados. Está prohibido usar textos como «eres bueno para…», «tu perfil es…» o porcentajes de afinidad.
- **No cambian las recomendaciones:** el backend decide (ADR 0003) y el contrato no recibe resultados de retos. Así se indica en la interfaz.
- **Sin datos personales:** no hay texto libre ni almacenamiento persistente, y no se envía nada a la red.

## 2. Ubicación en la experiencia

- **Selector opcional** al terminar las preguntas, cuando llegan las recomendaciones (`status = ready`): una tarjeta «NEXI Challenges · Prueba un minireto (opcional)» **debajo** de las recomendaciones. Nunca bloquea ni retrasa verlas.
- Texto fijo del selector: «Es solo para explorar. No cambia tus opciones».
- También se accede desde la vista de desarrollo `#/dev/retos`, que existe solo en desarrollo.
- **Salir** en cualquier momento devuelve a las recomendaciones sin pérdida y sin confirmación.

## 3. Tres retos MVP

| Reto | Idea | Interacción accesible | Fin |
|---|---|---|---|
| **Lógica** · «Secuencias» | De 4 a 6 patrones (formas y números) en los que se elige la pieza que sigue | Opciones como botones o radios, con descripción textual de cada patrón (no solo visual), y pistas opcionales | Completar o abandonar; sin límite de tiempo |
| **Diseño espacial** · «Arma el espacio» | Encajar de 3 a 5 piezas en una cuadrícula para llenar una forma (por ejemplo, un ambiente) | Arrastrar o, de forma equivalente, seleccionar la pieza y moverla con las flechas (R para rotar), con anuncios de posición en `aria-live`; casillas con coordenadas | Forma llena o «Terminar así» |
| **Emprendimiento** · «Kiosco escolar» | De 3 a 4 decisiones con recursos limitados (qué vender, precio, cómo invertir un presupuesto ficticio) y consecuencias narradas | Tarjetas de decisión con opción única y teclado | Resumen narrativo de las decisiones, **sin «correcto» ni puntaje** |

- El contenido es ficticio y está marcado como ejemplo, sin cifras reales del mercado.
- Los textos y los patrones se revisan con el equipo antes de 04.6.

## 4. Reflexión posterior

Al terminar un reto, el estudiante responde preguntas de opción cerrada, sin texto libre:

- «¿Cuánto lo disfrutaste?» (escala de 5, con etiquetas).
- «¿Qué te gustó más?» (opción múltiple, por ejemplo: resolver, crear, decidir, planificar o nada en especial).
- «¿Te gustaría hacer algo así más seguido?» (sí, tal vez o no).

NEXI responde con una frase neutral que **devuelve la reflexión**, sin interpretarla: «Te gustó *decidir* en este reto. Puedes tenerlo en cuenta al revisar tus opciones». No sugiere carreras.

## 5. Resultados tipados internos

```ts
type RetoId = 'logica_secuencias' | 'espacial_armar' | 'emprende_kiosco'
type ResultadoReto = {
  retoId: RetoId
  estado: 'completado' | 'abandonado'
  pasosRealizados: number           // interacción, no rendimiento
  reflexion: { disfrute: 1 | 2 | 3 | 4 | 5 | null; gustoMas: string[]; repetiria: 'si' | 'tal_vez' | 'no' | null }
}
```

- No hay aciertos, tiempos ni puntajes. Si la mecánica lo requiere para continuar (por ejemplo, en Secuencias), el acierto se usa solo **dentro** del reto y no forma parte del resultado.
- Los resultados viven en memoria durante la sesión y se descartan al salir o recargar.
- Los códigos de `gustoMas` se definen en una constante local; no son etiquetas del catálogo.

## 6. Arquitectura

```
features/juegos/
  ChallengeSelector.tsx       tarjeta y selector (carga diferida)
  retos/
    LogicaSecuencias.tsx      cada reto es independiente: props { onFinish(resultado), onExit() }
    EspacialArmar.tsx
    EmprendeKiosco.tsx
  Reflexion.tsx
  tipos.ts                    RetoId, ResultadoReto
  adaptador.ts                ChallengesAdapter (ver §7)
```

- **Independientes:** cada reto no conoce la orientación, el gateway ni la API. La orientación solo monta `ChallengeSelector`.
- **Carga diferida:** cada reto va en su propio chunk (`React.lazy`) y no se descarga hasta elegirlo.
- **Componentes reutilizados:** HeroUI, `OptionCard`, `NexiAvatar` (`descubrimiento` y `celebración`), Motion y tokens existentes.

## 7. Adaptador de integración (pendiente de acuerdo)

```ts
interface ChallengesAdapter { registrar(resultado: ResultadoReto): Promise<void> }
```

- **Implementación actual:** `LocalChallengesAdapter`, que no hace nada y no tiene red. No se crean endpoints ni campos.
- **Propuesta para discutir con backend** (no implementar sin acuerdo): si se aprueba, el backend definiría si los resultados se envían, cómo se representan (por ejemplo, como códigos de gusto del vocabulario controlado declarados por el estudiante en la reflexión) y si afectan al flujo. Cualquier efecto en las recomendaciones lo decidiría el dominio del backend, con su evidencia.

## 8. Accesibilidad y movimiento

- Cada reto se completa con teclado y lector de pantalla, con una alternativa a todo arrastre.
- La información no depende solo del color o la forma (texto y patrones), el contraste es AA y los objetivos táctiles miden al menos 44 px.
- Sin límites de tiempo, sonidos ni destellos.
- Se puede saltar y salir siempre, y las instrucciones son breves con un ejemplo.
- Con movimiento reducido, sin animaciones de piezas ni celebraciones con movimiento; solo cambios de estado instantáneos.
- El tono es juvenil, no infantil.

## 9. Criterios de aceptación (04.6)

1. El selector aparece solo con `ready`, debajo de las recomendaciones, con el texto «No cambia tus opciones», y es opcional.
2. Los tres retos funcionan en local, cada uno en su chunk diferido, sin red ni almacenamiento persistente.
3. Cada reto se completa con teclado y tiene una alternativa al arrastre; axe no reporta violaciones estructurales en ambos temas.
4. Con movimiento reducido no hay animaciones de movimiento.
5. La reflexión es de opción cerrada y produce un `ResultadoReto` tipado, sin puntajes ni tiempos.
6. Ningún texto hace afirmaciones psicométricas ni sugiere carreras.
7. `LocalChallengesAdapter` no realiza llamadas de red; la integración queda bloqueada hasta el acuerdo contractual.
8. Hay pruebas focalizadas por reto, reflexión, selector y adaptador, además de lint, typecheck, build y `git diff --check`.
