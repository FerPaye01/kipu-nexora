# Notas de decisión (para recordar rápido)

Registro corto de lo acordado. El detalle está en `logica-orientacion.md`.

## 1. Preguntas de confianza (autoeficacia) — INCLUIR

- Qué es: una pregunta del tipo "¿qué tan capaz te sientes de decidir bien esto?".
- Por qué: en los estudios de Gati/Rossier, la autoeficacia y la autoestima explican cerca del 38 % de las diferencias en dificultad para decidir. Es evidencia de que la confianza pesa, pero NO de que ese 38 % nos permita saber la carrera ideal de nadie.
- Decisión: v1 lleva al menos una pregunta de confianza con 5 botones etiquetados, y su respuesta ajusta el tono y cuánta información se muestra por turno.

## 2. Qué mide "eficacia" para nosotros

No podemos probar que la carrera elegida sea la mejor. Sí podemos medir señales:
- menos indecisión (certeza antes y después),
- más opciones consideradas (siempre ≥ 3 comparables),
- conoce mejor cada carrera (pregunta de cierre),
- completó el flujo y aceptó o descartó opciones con motivo.

No se prometen resultados. Se reportan como señales de un piloto.

## 3. Evidencia: lo que respalda y lo que no

- Gati/CDDQ: inspiración conceptual. "Más de 50 países en uso"; validación en 7, 13 y 16 países según el estudio. Sin validación en Perú.
- Estudios peruanos y latinoamericanos encontrados (Lambayeque, EPEV, USAT, Brasil, Argentina): son instrumentos de preguntas, no flujos adaptativos. Ninguno valida nuestro ruteo ni nuestros escenarios.
- Nuestros escenarios y rutas son construcción propia, no validados. Se dicen así en el pitch.

## 4. Registro anónimo de rutas (mejora medida, no promesa)

Objetivo: saber qué preguntas ayudan y cuáles hacen abandonar.
- Se guarda: id aleatorio de sesión, ruta, pregunta mostrada, respuesta como código, si abandonó, feedback por botones.
- No se guarda: texto libre, IP, nombres, colegio.
- Se reporta solo en agregados (≥ 5 sesiones por celda).
- Con el tiempo se arma un corpus de qué preguntar, cómo y cuándo. El árbol "aprendido" es mejora futura.

## 5. Ingresos y demanda laboral

- v1: archivo `backend/data/ingresos_demanda.csv` cargado a mano, con columnas `fuente` y `fecha`.
- Se prepara un script de extracción que formatee y estructure datos en ese mismo CSV, para reemplazar la carga manual sin tocar el backend.
- Después: probar PNDA-MCP (datos abiertos del Perú) y, si sirve, un servicio propio.
