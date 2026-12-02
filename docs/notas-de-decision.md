# Notas de decisión (para recordar rápido)

Registro corto de lo acordado. El detalle está en `logica-orientacion.md`, `cruce-evidencia-diseno.md` y `adr/`.

## 1. Preguntas de confianza (autoeficacia) — INCLUIR

- Qué es: una pregunta del tipo "¿qué tan capaz te sientes de decidir bien esto?".
- Por qué: en los estudios de Gati/Rossier, la autoeficacia y la autoestima explican cerca del 38 % de las diferencias en dificultad para decidir. Es evidencia de que la confianza pesa, pero NO de que ese 38 % nos permita saber la carrera ideal de nadie.
- Decisión: v1 lleva al menos una pregunta de confianza con 5 botones etiquetados, al inicio y al final. Su respuesta ajusta el tono y cuánta información se muestra por turno.

## 2. Qué mide "eficacia" para nosotros

No podemos probar que la carrera elegida sea la mejor. Sí podemos medir señales:
- menos indecisión (certeza antes y después),
- más confianza (antes y después),
- más opciones consideradas (siempre ≥ 3 comparables),
- conoce mejor cada carrera (pregunta de cierre),
- completó el flujo y aceptó o descartó opciones con motivo.

Que el alumno dude menos al final es una medida aceptada: los metaanálisis de intervenciones de carrera encuentran efectos mayores en autoeficacia para decidir. Se reportan como señales de un piloto, sin prometer resultados.

## 3. "Validado" tiene dos sentidos

- **Mide bien:** expertos revisaron las preguntas y las respuestas son coherentes. Lo tienen CASM-83, EPEV, el cuestionario de Lambayeque y el CDDQ.
- **Funciona:** se comparó con un grupo que no lo recibió. Lo tienen intervenciones de información: Perú (MineduLAB), Chile y Rep. Dominicana; en Colombia no cambió la matrícula.
- Nada de eso valida nuestro flujo. Cambiar la redacción o la escala rompe la validación del original.

## 4. Evidencia: lo que respalda y lo que no

- Gati/CDDQ: inspiración conceptual. "Más de 50 países en uso" (Levin et al., 2020; Rossier dice más de 60, citando a otros). La estructura se validó en 7, 13 y 16 países. Sin Perú.
- El 38 % es de Suiza y Francia. Dice que la confianza pesa en la dificultad; no adivina carreras ni dice qué pregunta es mejor.
- Estudios peruanos y latinoamericanos encontrados: instrumentos de preguntas, no flujos adaptativos.
- Nuestros escenarios y rutas son construcción propia, no validados.

## 5. Qué copiamos de lo que ya existe

- De Test Elige (Mi Carrera), SOVIO y CASM-83: cruzar gustos y capacidades con carreras (respaldo: Nye et al., 2012).
- De los experimentos de información: mostrar costo e ingreso de cada opción.
- De los metaanálisis, los 5 ingredientes: ejercicios escritos, retroalimentación individual, información laboral, modelado y apoyo. Y derivar a una persona, porque lo autoaplicado rinde menos.
- Modelado no va en v1: no inventamos testimonios.

## 6. Frase para el pitch

"Construcción propia basada en instrumentos existentes, lista para validar con un piloto." Es *a validar*, no *validado*.

## 7. Registro anónimo de rutas (mejora medida, no promesa)

Objetivo: saber qué preguntas ayudan y cuáles hacen abandonar.
- Se guarda: id aleatorio de sesión, ruta, pregunta mostrada, respuesta como código, si abandonó, feedback por botones.
- No se guarda: texto libre, IP, nombres, colegio.
- Se reporta solo en agregados (≥ 5 sesiones por celda).
- "Se expresa más" no siempre es bueno: se miran varias señales juntas.
- Con el tiempo se arma un corpus de qué preguntar, cómo y cuándo. El árbol "aprendido" es mejora futura.

## 8. Ingresos y demanda laboral: ETL con MCP (ADR 0004)

- Etapa 1 (ahora): CSV crudo cargado a mano en `backend/data/crudo/` → MCP curador (sin internet) limpia y valida → una persona aprueba → `backend/data/ingresos-demanda.csv`.
- Etapa 2 (si da tiempo): MCP extractor descarga de la página oficial a `crudo/`. Probar PNDA-MCP para buscar datasets del MTPE.
- El trabajo lo hace un script; el MCP es la puerta para que una IA lo use. Si el MCP falla, el script funciona solo.
- La API nunca llama al MCP: solo lee el CSV aprobado.
- Futuro profesional: servicio custodiado con versiones en lugar de CSV.

## 9. Contratos y uso de la IA (contrato v0.2 y ADR 0005, aceptados el 29-11)

- Contratos: modelos Pydantic → FastAPI publica `/openapi.json` → el frontend genera sus tipos. Una sola fuente de verdad.
- El backend define el formulario: cada respuesta trae la siguiente pregunta (tipo, opciones con código) y el frontend la dibuja.
- Validaciones en 6 capas; la del frontend es solo experiencia, no seguridad.
- Sin LangGraph en v1: máquina de estados propia y llamadas directas al modelo con salida estructurada (Pydantic). LangGraph queda para un futuro chat libre con herramientas.

## 10. Motor v1 (aceptado el 29-11; revisar a detalle después)

- Puntaje = peso_gusto × gusto + peso_capacidad × capacidad + peso_viabilidad × viabilidad (dinero y tiempo). Detalle en `logica-orientacion.md` §3.
- Pesos: el gusto parte con 2 puntos (1 si dijo "No sé qué me gusta"), capacidad y viabilidad con 1; cada dilema suma 2 al elegido o 1 a cada uno si "Me da igual".
- Dinero: si el mínimo es mayor que 0 y entra en el presupuesto, es "privada alcanzable, desde S/ mínimo".
- Presupuesto: se usa el límite bajo de cada rango; "No sé" cuenta como 0.
- Pesos fijos en v1. **Pesos dinámicos = etapa 2**: los gustos de un adolescente todavía cambian y muchos los descubren estudiando.
- Banco de preguntas v1: `backend/data/banco-preguntas.yaml` (31 preguntas, incluida `S3_reto` de los NEXI Challenges).
- Plan para construir el backend con Claude Code: `docs/plan-backend.md`.

## 11. Descartado

- Actividad económica (CIIU) del MCP de SUNAT: no la necesitamos.
