/**
 * FIXTURE DE DESARROLLO (05.4) · Elecciones de ejemplo para el laboratorio `#/dev/perfil`.
 * Preguntas y etiquetas copiadas LITERALMENTE de `backend/data/banco-preguntas.yaml` (v1.0); la combinación de
 * respuestas es un ejemplo de desarrollo, no la de un estudiante. Se construyen con la misma regla productiva
 * (`declaracionDe`). No se usa como respaldo en producción ni modifica P01–P10.
 */
import { respuesta } from '@/features/orientation/questions/validacion'
import type { PreguntaVista } from '@/features/orientation/model/vista'
import { TURNOS_FIXTURE } from '@/features/orientation/fixtures/preguntas.fixture'
import { declaracionDe, registrarDeclaracion } from '../model/mapa'
import type { DeclaracionVista } from '../model/perfil'

const op = (codigo: string, etiqueta: string) => ({ codigo, etiqueta, descripcion: null })
const unica = { ayuda: null, minSelecciones: 1, maxSelecciones: 1, permiteSaltar: false, permiteTexto: false }

const S3_AMBICION: PreguntaVista = {
  id: 'S3_ambicion', tipo: 'opcion_unica', texto: 'Al terminar el colegio, ¿qué prefieres?', ...unica,
  opciones: [op('trabajar_pronto', 'Empezar a trabajar pronto (unos 3 años de estudio)'), op('formarme_mas', 'Formarme más tiempo (5 años o más)'), op('no_se', 'Todavía no sé')],
}
const S4_GUSTO_VS_VIABILIDAD: PreguntaVista = {
  id: 'S4_gusto_vs_viabilidad', tipo: 'dilema', texto: '¿Y entre estas dos?', ...unica,
  opciones: [op('a', 'Algo que me encanta, aunque cueste más o dure más'), op('b', 'Algo que me gusta y que puedo pagar o terminar antes'), op('igual', 'Me da igual')],
}
const S3_PREOCUPACION: PreguntaVista = {
  id: 'S3_preocupacion', tipo: 'opcion_multiple', texto: '¿Qué es lo que más te preocupa al elegir?', ayuda: null,
  minSelecciones: 1, maxSelecciones: 2, permiteSaltar: false, permiteTexto: false,
  opciones: [op('tiempo', 'Demorar mucho en empezar a trabajar'), op('costo', 'Que sea muy cara'), op('aguante', 'No aguantar una carrera larga o difícil'),
    op('familia', 'Lo que diga mi familia'), op('equivocarme', 'Equivocarme de carrera'), op('notas', 'Mis notas'),
    op('ciudad', 'Tener que mudarme de ciudad'), op('nada', 'Nada en especial')],
}

const elecciones: [PreguntaVista, string[]][] = [
  [S3_AMBICION, ['trabajar_pronto']],
  [TURNOS_FIXTURE.dilema.pregunta!, ['a']], // S4_gusto_vs_facilidad, ya copiada del banco en 04.2
  [S4_GUSTO_VS_VIABILIDAD, ['igual']],
  [S3_PREOCUPACION, ['costo', 'equivocarme']],
]

export const DECLARACIONES_FIXTURE: readonly DeclaracionVista[] = elecciones.reduce<DeclaracionVista[]>(
  (lista, [pregunta, codigos]) => registrarDeclaracion(lista, declaracionDe(pregunta, respuesta(pregunta, { codigos }))), [])
