/**
 * FIXTURE: no es un dato real ni un servicio de orientación.
 * Copias de `backend/data/banco-preguntas.yaml` (v1.0) y de los ejemplos de `docs/api-contract.md`,
 * solo para desarrollo (#/dev/orientacion) y pruebas. Los campos ausentes en el banco usan los
 * valores del tipo descritos en el contrato (opción única → 1 selección; permite_saltar → false).
 */
import type { PreguntaVista, TipoPregunta, TurnoVista } from '../model/vista'

const unica = { minSelecciones: 1, maxSelecciones: 1, permiteSaltar: false, permiteTexto: false }
const op = (codigo: string, etiqueta: string, descripcion: string | null = null) => ({ codigo, etiqueta, descripcion })

const preguntas: Record<TipoPregunta, PreguntaVista> = {
  opcion_unica: {
    id: 'S0_aviso', tipo: 'opcion_unica', ayuda: null, ...unica,
    texto: 'Antes de empezar: no te pediremos tu nombre ni datos personales. Guardamos tus respuestas sin saber quién eres, solo para mejorar las preguntas. Puedes salir cuando quieras.',
    opciones: [op('entendido', 'Entendido, empecemos')],
  },
  texto_corto: {
    id: 'S1_descripcion', tipo: 'texto_corto',
    texto: 'Cuéntame en una o dos frases qué te gusta hacer o si ya tienes una carrera en mente. No pongas tu nombre.',
    ayuda: 'Si prefieres, puedes saltarla.', opciones: [], minSelecciones: 0, maxSelecciones: 0, permiteSaltar: true, permiteTexto: true,
  },
  escala_5: {
    id: 'S1_confianza', tipo: 'escala_5', ayuda: null, ...unica,
    texto: '¿Qué tan capaz te sientes de elegir bien tu carrera?',
    opciones: [op('1', 'Nada capaz'), op('2', 'Poco capaz'), op('3', 'Más o menos'), op('4', 'Bastante capaz'), op('5', 'Muy capaz')],
  },
  opcion_multiple: {
    id: 'S2_dificultad', tipo: 'opcion_multiple', texto: '¿Qué es lo que más te complica ahora?', ayuda: 'Puedes elegir hasta 2.',
    minSelecciones: 1, maxSelecciones: 2, permiteSaltar: true, permiteTexto: false,
    opciones: [
      op('no_se_que_me_gusta', 'No sé qué me gusta'), op('no_conozco_carreras', 'No conozco bien las carreras'),
      op('no_se_por_donde_empezar', 'No sé por dónde empezar'), op('me_gustan_varias', 'Me gustan varias y no me decido'),
      op('familia_otra_cosa', 'Mi familia quiere otra cosa'), op('dinero', 'No sé si me alcanza el dinero'),
      op('miedo_equivocarme', 'Me da miedo equivocarme'), op('ya_tengo_idea', 'Ya tengo una idea'),
      op('ahora_no', 'Ahora no quiero pensar en esto'),
    ],
  },
  swipe: {
    id: 'S3_gustos_swipe', tipo: 'swipe', texto: 'Desliza las tarjetas: ¿qué te gustaría hacer?', ayuda: 'A la derecha lo que te guste. No hay respuestas malas.',
    minSelecciones: 0, maxSelecciones: 19, permiteSaltar: true, permiteTexto: false,
    opciones: [
      op('tecnologia', 'Tecnología', 'Computadoras, internet y aparatos'), op('programar', 'Programar', 'Crear apps, juegos o páginas web'),
      op('datos', 'Trabajar con datos', 'Encontrar patrones en información'), op('investigar', 'Investigar', 'Descubrir cómo y por qué pasan las cosas'),
      op('salud', 'Cuidar la salud', 'Prevenir y curar enfermedades'), op('ayudar_a_personas', 'Ayudar a personas', 'Acompañar, cuidar o apoyar a otros'),
      op('negocios', 'Negocios', 'Vender, comprar y hacer crecer empresas'), op('organizar', 'Organizar', 'Planificar y poner orden en proyectos'),
      op('numeros', 'Números', 'Cuentas, cálculos y presupuestos'), op('creatividad', 'Creatividad', 'Inventar ideas nuevas'),
      op('diseno', 'Diseñar', 'Espacios, ropa, logos o pantallas'), op('armar_cosas', 'Armar cosas', 'Montar, ensamblar y probar'),
      op('maquinas', 'Máquinas', 'Motores, equipos y cómo funcionan'), op('trabajo_manual_de_precision', 'Trabajo manual de precisión', 'Tareas finas con las manos'),
      op('idiomas', 'Idiomas', 'Hablar con gente de otros países'), op('debatir', 'Debatir', 'Argumentar y defender ideas'),
      op('naturaleza', 'Naturaleza', 'Plantas, animales y ambiente'), op('construccion', 'Construcción', 'Casas, puentes y obras'),
      op('contar_historias', 'Contar historias', 'Escribir, grabar o comunicar'),
    ],
  },
  notas_cursos: {
    id: 'S3_notas', tipo: 'notas_cursos', texto: '¿Qué nota sacas normalmente en estos cursos?', ayuda: 'Si no te acuerdas, elige «No sé».',
    minSelecciones: 0, maxSelecciones: 0, permiteSaltar: true, permiteTexto: false,
    opciones: [
      op('matematica', 'Matemática'), op('comunicacion', 'Comunicación'), op('ciencia_y_tecnologia', 'Ciencia y Tecnología'),
      op('ciencias_sociales', 'Ciencias Sociales'), op('ingles', 'Inglés'), op('arte_y_cultura', 'Arte y Cultura'),
      op('educacion_para_el_trabajo', 'Educación para el Trabajo'),
    ],
  },
  rango_presupuesto: {
    id: 'S3_presupuesto', tipo: 'rango_presupuesto', ...unica,
    texto: '¿Cuánto crees que tu familia podría pagar al mes por tus estudios?', ayuda: 'Es un estimado tuyo; luego puedes confirmarlo con tu familia.',
    opciones: [
      op('hasta_700', 'Menos de S/ 700, o solo pública o con beca'), op('700_1200', 'Entre S/ 700 y S/ 1,200 al mes'),
      op('1200_1800', 'Entre S/ 1,200 y S/ 1,800 al mes'), op('mas_1800', 'Más de S/ 1,800 al mes'), op('no_se', 'No sé'),
    ],
  },
  dilema: {
    id: 'S4_gusto_vs_facilidad', tipo: 'dilema', texto: '¿Qué prefieres?', ayuda: null, ...unica,
    opciones: [op('a', 'Algo que me encanta, aunque me cueste'), op('b', 'Algo que me gusta y se me da fácil'), op('igual', 'Me da igual')],
  },
  feedback: {
    id: 'S6_feedback', tipo: 'feedback', ayuda: null, ...unica,
    texto: '¿Qué te parecen estas opciones? Toca una tarjeta y dime qué piensas, o sigue cuando quieras.',
    opciones: [
      { ...op('me_interesa', 'Me interesa'), requiereCarrera: true }, { ...op('muy_cara', 'Muy cara'), requiereCarrera: true },
      { ...op('muy_larga', 'Muy larga'), requiereCarrera: true }, { ...op('muy_dificil', 'Se ve muy difícil'), requiereCarrera: true },
      { ...op('no_me_veo', 'No me veo ahí'), requiereCarrera: true }, { ...op('mis_papas_no', 'Mi familia no la aceptaría'), requiereCarrera: true },
      { ...op('quiero_mas_info', 'Quiero saber más'), requiereCarrera: true }, { ...op('continuar', 'Listo, sigamos'), requiereCarrera: false },
    ],
  },
}

const etapas: Record<TipoPregunta, TurnoVista['etapa']> = {
  opcion_unica: 'S0', texto_corto: 'S1', escala_5: 'S1', opcion_multiple: 'S2', swipe: 'S3',
  notas_cursos: 'S3', rango_presupuesto: 'S3', dilema: 'S4', feedback: 'S6',
}

/** Turnos de ejemplo por tipo. Solo `opcion_multiple` reproduce el ejemplo del contrato (mensaje y completitud 20). */
export const TURNOS_FIXTURE: Record<TipoPregunta, TurnoVista> = Object.fromEntries(
  (Object.keys(preguntas) as TipoPregunta[]).map(tipo => [tipo, {
    __fixture: true,
    status: 'questioning',
    etapa: etapas[tipo],
    completitud: tipo === 'opcion_multiple' ? 20 : null,
    mensajeNexi: tipo === 'opcion_multiple' ? 'Gracias por contarme. Vamos a ver qué es lo que más te complica.' : 'Mensaje de ejemplo de NEXI (fixture).',
    pregunta: preguntas[tipo],
    // Única carrera del ejemplo del contrato; no se inventan otras.
    carrerasFeedback: tipo === 'feedback' ? [{ careerId: 'C27', nombre: 'Desarrollo de Software' }] : [],
  } satisfies TurnoVista]),
) as Record<TipoPregunta, TurnoVista>
