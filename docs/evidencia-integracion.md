# Evidencia de integración backend + frontend (02-12-2026)

Rama `prueba-integracion`: une `feat/agent-core` (backend) y `feat/fullstack-integration` (frontend). Se levantó todo con `scripts/iniciar-integracion.sh` y se recorrió la app en Chrome.

## Cómo se probó

| Pieza | Configuración |
|---|---|
| Backend | `:8000`, `LLM_PROVIDER=gemini` (`gemini-3.1-flash-lite`), `IA_REFORMULAR=true`, sesiones en memoria |
| Frontend | `:5173`, ruta de desarrollo `#/dev/orientacion-real` (laboratorio con el gateway HTTP real) |
| Navegador | Chrome con la extensión de Claude, recorrido grabado en `nexora_integracion_S0_a_S8.gif` (50 cuadros) |

## Recorrido S0 → S8: qué se comprobó

| Paso | Resultado |
|---|---|
| Conexión | El laboratorio muestra "Disponible. Contrato 0.2 · 40 carreras · banco 1.0 · proveedor gemini" ✅ |
| S0 aviso | Se muestra el texto del banco sin reformular (guarda I.3) ✅ |
| S1 texto libre | "Me encanta armar maquetas y quiero estudiar ingeniería civil" → Gemini extrae gustos y la hipótesis C07; la pregunta mantiene "No pongas tu nombre." ✅ |
| S2 | 9 opciones, máximo 2; "Ya tengo una idea" → ruta directa ✅ |
| S3 contraparte | "Ingeniería Civil dura 5 años y pide examen de admisión… S/ 2,400…" (datos del catálogo) ✅ |
| S3 swipe | 19 tarjetas, modo lista, envío de códigos ✅ |
| S3 notas | 7 cursos; C en Matemática → aparece la pregunta de coherencia justo después ✅ |
| S3 presupuesto | Texto original del banco: la guarda descartó la reformulación con "pensión/universidad" ✅ |
| S4 dilemas | Dos tarjetas y "Me da igual" ✅ |
| S5 recomendaciones | C07 Ingeniería Civil (hipótesis confirmada, primera), C25 Arquitectura, C30 Diseño y Desarrollo Web, con porqué, estado económico, requisitos, pensión, salidas y `oficial_manantial` ✅ |
| S6 retroalimentación | Usa `requiere_carrera` ("Listo, sigamos: no necesita elegir carrera"). Arquitectura + "Se ve muy difícil" → "Quité Arquitectura porque dijiste que se ve muy difícil. Entra Diseño Gráfico, que también encaja con lo que me contaste." ✅ |
| S7 medición y compartir | 3 escalas; "Sí, después" → código `7LU2NK`, "Vence en 7 días" ✅ |
| S8 cierre | "Listo. Tus opciones quedan aquí para que las revises cuando quieras." ✅ |
| Retomar | `POST /resume` con `7LU2NK` → `S7_familia_gusto_vs_facilidad` ✅ |
| Consola del navegador | Sin errores ✅ |
| Registro anónimo | Eventos con códigos; recomendación `['C07', 'C25', 'C30']`; sin texto libre ✅ |

## Observaciones

### Para el frontend (Miguel)
1. **La entrada pública sigue desactivada:** en el onboarding, "Comenzar orientación" dice "La orientación se habilita en la próxima fase". Hoy solo se llega al flujo real por `#/dev/orientacion-real`.
2. **Modos familia marcados "Próximamente"** en el paso 3 del onboarding, aunque el backend ya los soporta (en vivo, diferido con código y retomar).
3. **El código de retorno solo aparece dentro del texto de Nexi.** Conviene mostrar `codigo_retorno` destacado (copiable) cuando llega.
4. **Pregunta y burbuja repiten el mismo texto** (por la decisión 3.1, compatibilidad con v0.1). El frontend puede ocultar la burbuja cuando coincide con `pregunta.texto`.

### Para el backend
1. **Espera de hasta ~8 s por turno con Gemini** ("NEXI está pensando…"), por la reformulación. Refuerza la recomendación de `IA_REFORMULAR=false` para la demo.
2. **Reformulación sin signos de pregunta:** S1_confianza llegó como "Qué tan seguro te sientes… Cuéntame qué tan capaz te sientes de tomar esa decisión." Una guarda posible: si el texto base tiene "?", el nuevo también debe tenerlo.
3. **Agregados menores de la IA**, por ejemplo "¡Cuéntanos tus planes!" en el swipe. No cambian el sentido.

## Casos límite en la interfaz (02-12-2026, tarde)

Rama `prueba-integracion` actualizada con `feat/agent-core` (`f8cddc2`) y `feat/fullstack-integration` (`9340072`, la versión cerrada de Miguel: incluye `c677af9` puerta pública y la integración de retos). Entrada por la puerta pública (portada → onboarding → `#/orientacion`), con Gemini y `IA_REFORMULAR=false`. Grabación: `nexora_casos_limite_ui.gif`. Antes se corrieron 20 casos límite por la API (20/20 correctos).

| Caso | Resultado |
|---|---|
| Entrada pública | "Comenzar orientación" habilitado; el paso 3 ya solo ofrece "Solo yo", con la familia al final ✅ |
| Texto con nombre, DNI y celular | Gemini extrae los gustos; ni el DNI, ni el celular, ni el nombre quedan en el registro del backend; el navegador solo guarda el estado del onboarding y el tema ✅ |
| Frase de riesgo en "¿Qué carrera tienes en mente?" | Tarjeta "Podemos hacer una pausa" con Línea 113 opción 5 y Línea 100, y luego las opciones seguir, no hablar o parar ✅ |
| "Prefiero parar por ahora" | La pregunta pendiente vuelve. El frontend oculta el código ("no disponible en esta versión") porque la reanudación pública seguía apagada ⚠️ |
| Saltar todo lo que se puede | 3 opciones con el aviso de primer paso; los tres porqués usan el texto de respaldo ✅ |
| `S3_reto` | Integrado en el frontend: "3 miniretos de pocos minutos", aviso de que no son exámenes. Salir de un reto sin reflexión desactiva "Enviar" y deja "Saltar" ✅ |
| **Recargar la página (F5) a mitad del flujo** | **Se pierde la orientación:** "No hay una sesión activa… no se puede recuperar en esta versión". En el backend la sesión sigue viva ❌ |

### Observaciones
- **Recarga (F5):** es el hallazgo más importante. Un estudiante recarga la página o el celular recarga la pestaña, y pierde todo. Hace falta que el frontend guarde el `session_id` (por ejemplo, en `sessionStorage`) y que pueda pedir el turno vigente al volver.
- **Código al pausar:** ya se puede mostrar, porque la reanudación quedó validada con Supabase real.
- **Texto engañoso:** después de recomendar, la tarjeta de retos dice "Lo que compartiste en la etapa de retos ya se envió" aunque se haya saltado esa etapa.
- **Porqués repetidos:** si se salta todo, las 3 tarjetas tienen el mismo porqué de respaldo. Es honesto, pero repetitivo.

## Pruebas de perfiles en producción (02-12-2026, noche)

Vercel + Render + Supabase, con Gemini. Los perfiles B, C y D se recorrieron en la interfaz y también por la API: dieron las mismas 3 carreras. El desglose sale de las sesiones guardadas en Supabase.

| Perfil | Respuestas clave | Pesos (gusto/capacidad/viabilidad) | Recomendó | Lectura |
|---|---|---|---|---|
| A · Salud con poco dinero | salud y ayudar, AD en Ciencia y Comunicación, C en Matemática, menos de S/ 700, formarme más, costo | 0,60 / 0,20 / 0,20 | Enfermería (0,944), Enfermería Técnica (0,914), Medicina Humana (0,894) | ✅ Coherente |
| B · Artista | dibujar, diseño y creatividad, AD en Arte, C en Matemática, más de S/ 1,800, formarme más, reto "Diseña tu espacio" | 0,60 / 0,20 / 0,20 | Diseño Gráfico (0,967), Arquitectura (0,844), Marketing Digital y Publicidad (0,787) | ✅ Coherente; la C en Matemática solo baja la capacidad de Arquitectura |
| C · Tecnología con apuro | tecnología y programar, A en Matemática, S/ 700–1,200, trabajar pronto, tiempo y costo | 0,30 / 0,20 / 0,50 | Diseño y Desarrollo Web (0,792), Desarrollo de Software (0,685), Ingeniería de Sistemas (0,580) | ⚠️ Ver punto 2 |
| D · Indeciso (salta todo) | "No sé qué me gusta", sin notas, presupuesto y ambición "No sé", dilemas "Me da igual" | 0,33 / 0,33 / 0,33 | Desarrollo de Software, Redes y Computación en la Nube, Ingeniería de Sistemas (0,407) | ⚠️ Ver punto 1 |

### Pendientes para decidir (sin cambios en el código por ahora)
1. **Empate total cuando no hay datos (perfil D).** Las carreras empatan en 0,407 y el desempate por mayor V, luego menor duración y luego id deja primero a las técnicas con id más bajo (C27, C28). Por eso alguien que no dijo nada recibe "tecnología". Va con el aviso de "primer paso", pero la elección es arbitraria. **Propuesta:** con empate total, elegir 3 carreras de áreas distintas.
2. **La mezcla técnica y universitaria contra "trabajar pronto" (perfil C).** La regla del paso 4 (si hay restricción, mezclar tipos) mete Ingeniería de Sistemas (5 años, 0,580) y deja afuera a Soporte de TI (3 años, 0,675), aunque el estudiante pidió trabajar pronto. En el perfil A pasa lo inverso: entra una técnica de 3 años con "formarme más". **Pregunta para el equipo:** ¿la mezcla debe respetar la ambición declarada?

### Para el frontend
- **S6 · Feedback:** al enviar "Quiero quitar X", el backend cambia la carrera y Nexi lo explica en el chat, pero ese mensaje queda arriba, fuera de la vista. Parece que "no pasó nada" o que las tarjetas solo se regeneraron. Conviene mostrar la respuesta de Nexi junto a la tarjeta de S6 o llevar la vista hasta ella.
- Al correr toda la suite, `RetosEnResultados.test.tsx` falla por tiempo en 1 de 424 pruebas; sola pasa 10/10.
