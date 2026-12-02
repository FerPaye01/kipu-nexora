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
