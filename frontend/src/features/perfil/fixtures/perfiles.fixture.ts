/**
 * FIXTURE · Perfiles ficticios OFICIALES P01–P10 (`backend/data/manantial-perfiles.csv`), solo desarrollo y pruebas.
 * Se copian únicamente los campos compatibles con `PerfilVista`. Se OMITEN a propósito `edad`, `grado` y `ciudad`
 * (minimización) y `preferencia` y `preocupacion` (posible texto libre sin confirmar como opción cerrada).
 * Una prueba verifica que coinciden con el CSV.
 */
import type { PerfilVista } from '../model/perfil'

export const PERFILES_FIXTURE = {
  P01: { intereses: ['tecnología', 'programar', 'videojuegos'], fortalezas: ['lógica', 'paciencia'], notas: { matematica: 'AD', comunicacion: 'A', ciencia_y_tecnologia: 'A', ciencias_sociales: 'B', ingles: 'A', arte_y_cultura: 'B', educacion_para_el_trabajo: 'B' }, presupuestoMensual: 800 },
  P02: { intereses: ['salud', 'ayudar a personas', 'deporte'], fortalezas: ['empatía', 'constancia'], notas: { matematica: 'B', comunicacion: 'A', ciencia_y_tecnologia: 'AD', ciencias_sociales: 'A', ingles: 'B', arte_y_cultura: 'B', educacion_para_el_trabajo: 'A' }, presupuestoMensual: 1500 },
  P03: { intereses: ['dibujar', 'diseño', 'redes sociales'], fortalezas: ['creatividad', 'comunicación visual'], notas: { matematica: 'C', comunicacion: 'A', ciencia_y_tecnologia: 'B', ciencias_sociales: 'A', ingles: 'B', arte_y_cultura: 'AD', educacion_para_el_trabajo: 'A' }, presupuestoMensual: 600 },
  P04: { intereses: ['idiomas', 'viajar', 'atender personas'], fortalezas: ['sociabilidad', 'inglés'], notas: { matematica: 'B', comunicacion: 'A', ciencia_y_tecnologia: 'B', ciencias_sociales: 'AD', ingles: 'AD', arte_y_cultura: 'A', educacion_para_el_trabajo: 'B' }, presupuestoMensual: 500 },
  P05: { intereses: ['negocios', 'emprender', 'liderar'], fortalezas: ['organización', 'iniciativa'], notas: { matematica: 'A', comunicacion: 'A', ciencia_y_tecnologia: 'B', ciencias_sociales: 'A', ingles: 'B', arte_y_cultura: 'B', educacion_para_el_trabajo: 'AD' }, presupuestoMensual: 1200 },
  P06: { intereses: ['máquinas', 'reparar equipos', 'autos'], fortalezas: ['trabajo manual', 'resolver problemas'], notas: { matematica: 'B', comunicacion: 'C', ciencia_y_tecnologia: 'B', ciencias_sociales: 'B', ingles: 'C', arte_y_cultura: 'B', educacion_para_el_trabajo: 'AD' }, presupuestoMensual: 400 },
  P07: { intereses: ['medio ambiente', 'naturaleza', 'investigar'], fortalezas: ['curiosidad', 'observación'], notas: { matematica: 'A', comunicacion: 'A', ciencia_y_tecnologia: 'AD', ciencias_sociales: 'A', ingles: 'B', arte_y_cultura: 'B', educacion_para_el_trabajo: 'B' }, presupuestoMensual: 900 },
  P08: { intereses: ['debatir', 'leer', 'sociedad'], fortalezas: ['argumentación', 'redacción'], notas: { matematica: 'B', comunicacion: 'AD', ciencia_y_tecnologia: 'B', ciencias_sociales: 'AD', ingles: 'A', arte_y_cultura: 'B', educacion_para_el_trabajo: 'B' }, presupuestoMensual: 1800 },
  P09: { intereses: ['números', 'orden', 'analizar'], fortalezas: ['cálculo', 'responsabilidad'], notas: { matematica: 'AD', comunicacion: 'B', ciencia_y_tecnologia: 'A', ciencias_sociales: 'A', ingles: 'C', arte_y_cultura: 'C', educacion_para_el_trabajo: 'A' }, presupuestoMensual: 300 },
  P10: { intereses: ['música', 'videos', 'varias cosas'], fortalezas: ['creatividad', 'curiosidad'], notas: { matematica: 'B', comunicacion: 'B', ciencia_y_tecnologia: 'B', ciencias_sociales: 'B', ingles: 'B', arte_y_cultura: 'A', educacion_para_el_trabajo: 'B' }, presupuestoMensual: 1000 },
} as const satisfies Record<string, PerfilVista>

export type PerfilFixtureId = keyof typeof PERFILES_FIXTURE
