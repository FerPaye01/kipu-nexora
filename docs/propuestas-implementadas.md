# Propuestas implementadas (fuera del plan)

Registro de decisiones que **no estaban** en `plan-backend.md`, `logica-orientacion.md` ni el contrato, y que se implementaron durante la construcción del backend. Cada una indica si la aprobó el equipo o si fue una interpretación menor tomada al implementar.

Si algo de aquí no les convence, se cambia en el archivo indicado y se actualiza esta lista.

| Marca | Significado |
|---|---|
| **Aprobada** | Se preguntó y el dueño del repo la aprobó (fecha) |
| **Interpretación** | El plan era ambiguo o no lo decía; se eligió la opción más literal o segura |

## Fase 0 · Andamiaje

| # | Qué | Marca | Dónde |
|---|---|---|---|
| 0.1 | Versiones exactas (`==`) en `requirements*.txt`, probadas con Python 3.12 | Interpretación | `backend/requirements*.txt` |
| 0.2 | Con `SESIONES_BACKEND=supabase` se exige `SUPABASE_URL` además de `SUPABASE_SECRET_KEY` | Interpretación | `backend/src/config.py` |
| 0.3 | Las rutas de `.env` se resuelven desde `backend/`, sin importar desde dónde se arranque | Interpretación | `backend/src/config.py` |
| 0.4 | `.gitattributes`: los `.bat` con fin de línea CRLF (Windows) y los `.sh` con LF | Interpretación | `.gitattributes` |
| 0.5 | Mensajes de los `.bat` sin tildes (la consola de Windows las muestra mal); `probar-backend.bat` hace `pause` al final | Interpretación | `backend/scripts/*.bat` |
| 0.6 | `/api/v1/health` responde por ahora solo `estado` y `contrato`; el resto llega en la Fase 3 | Aprobada (29-11) | `backend/src/main.py` |

## Fase 1 · Dominio y datos

| # | Qué | Marca | Dónde |
|---|---|---|---|
| 1.1 | **Porqué vacío:** si no aplica ninguna frase, se usa "Es una opción para explorar: todavía sé poco de lo que te gusta." | Aprobada (29-11) | `domain/explicaciones.py` |
| 1.2 | **Hipótesis confirmada:** entra siempre primera entre las 3, con su aviso de costo, aunque no tenga ruta pública (se trata como una fijada). Si la excluyen en S6, sale | Aprobada (29-11) | `domain/motor.py` |
| 1.3 | Extracción por reglas: una palabra encuentra sus terminaciones ("arte" → "artes"); si una frase está dentro de otra más larga, gana la larga ("redes sociales" no suma `redes`); si se nombran dos carreras, cuenta la primera (§4) y, si empiezan igual, la de nombre más largo | Interpretación | `domain/gustos.py` |
| 1.4 | El catálogo no arranca si una duración no es 3, 5, 6 o 7 años (la tabla de §3.7 solo cubre esas) o si hay ids repetidos | Interpretación | `adapters/outbound/catalogo_csv.py` |
| 1.5 | Completitud: responder "No sé" en ambición o presupuesto cuenta como dato conocido; saltar la preocupación no cuenta | Interpretación | `domain/motor.py` |
| 1.6 | Sin presupuesto (`None`) se trata como "No sé": P = 0 y el texto antepone "Con el presupuesto por confirmar: " | Interpretación | `domain/economia.py` |
| 1.7 | En S5 el aviso de primer paso va **antes** de "Con lo que me contaste, estas 3 opciones…" | Interpretación | `domain/explicaciones.py` |
| 1.8 | `alerta_o_consejo` queda vacío en una carrera "privada alcanzable" sin avisos (el formato final se decide en la Fase 3) | Interpretación | `domain/explicaciones.py` |
| 1.9 | Nuevo archivo `domain/demo.py` para pasar un perfil de demo al perfil del motor (§7.1); el puerto del catálogo suma `vocabulario()` y `cursos()` | Interpretación | `domain/demo.py`, `domain/puertos.py` |
| 1.10 | Listas en los textos: "a, b y c", y "e" antes de un sonido i ("datos e investigar") | Interpretación | `domain/explicaciones.py` |

**Pendiente de decidir:** la preocupación de P01 dice "muy **cara**", pero la lista de palabras de §7.1 dice "caro", así que no se detecta como `costo`. Hoy no cambia su resultado (P01 ya tiene restricción por "trabajar pronto"). Si el equipo quiere, se agrega "cara" a la lista.

## Fase 2 · Banco y flujo

| # | Qué | Marca | Dónde |
|---|---|---|---|
| 2.1 | **Textos de S6** (ver tabla abajo) | Aprobada (01-12) | `domain/retroalimentacion.py` |
| 2.2 | **Frase del área en el porqué:** si la carrera es de un área que el estudiante eligió, se suma "Es del área que elegiste: {área}." después de la frase de gustos. Se mantiene el máximo de 3 frases, así que puede quedar fuera la de duración | Aprobada (01-12) | `domain/explicaciones.py` |
| 2.3 | La validación del banco vive en un solo lugar (`banco_yaml.py`); `scripts/validar_banco.py` ahora la usa (antes tenía su propia copia) | Interpretación | `adapters/outbound/banco_yaml.py`, `scripts/validar_banco.py` |
| 2.4 | La validación también revisa `efectos_si_salta`, que `requiere_carrera` sea booleano y que `rutas_sin_dilemas` tenga rutas válidas | Interpretación | `adapters/outbound/banco_yaml.py` |
| 2.5 | Al saltar una pregunta se aplican sus `efectos_si_salta` del banco (por ejemplo, saltar S2 lleva a exploración) | Interpretación | `domain/flujo.py` |
| 2.6 | `R_presion` se marca como ya preguntada tanto si la inserta S2 ("Mi familia quiere otra cosa") como si la dispara un mensaje ambiguo: no se pregunta dos veces | Interpretación | `domain/flujo.py` |
| 2.7 | El turno que trae las recomendaciones responde con estado `S5` (aunque la pregunta que llega sea `S6_feedback`), como en el ejemplo del contrato | Interpretación | `domain/flujo.py` |
| 2.8 | `career_id` en una pregunta que no es `feedback`, o `valor` en una que no es `notas_cursos`, se rechaza como respuesta inválida | Interpretación | `domain/flujo.py` |
| 2.9 | Nota comparativa de familia generalizada a partir del ejemplo de §5.4: "Coinciden en …" (si hay coincidencias), "Para el estudiante pesa más …; para la familia, …" (o solo uno de los dos lados) y siempre "Estas 3 opciones quedan bien para ambos." | Interpretación | `domain/familia.py` |
| 2.10 | Al retomar con código, la familia responde sus dilemas y después se vuelve a mostrar S8 | Interpretación | `domain/flujo.py` |

### Textos de S6 (2.1)

| Motivo | Texto |
|---|---|
| Muy cara | "Quité {nombre} y las que no tienen opción pública porque dijiste que es muy cara. Entra {nueva}, que tiene opción pública o con beca." (o "…que entra en tu presupuesto estimado.") |
| Muy larga | "Quité las de {d} años o más porque dijiste que {nombre} es muy larga. Entra {nueva}, que dura {d2} años." |
| Se ve muy difícil / No me veo ahí | "Quité {nombre} porque dijiste que se ve muy difícil / no te ves ahí. Entra {nueva}, que también encaja con lo que me contaste." |
| Si quedarían menos de 3 | "No quité {nombre}: quedarían menos de 3 opciones para comparar." |
| Me interesa | "Listo, {nombre} queda fija entre tus opciones." |
| Mi familia no la aceptaría | "Lo tengo en cuenta: al final te propongo verlo con tu familia." |
| Quiero saber más | "{nombre} dura {d} años. Requisitos: {requisitos}. Salidas laborales: {salidas}." |

Si entran varias carreras a la vez, se dice "Entran {a} y {b}." sin la razón corta.
