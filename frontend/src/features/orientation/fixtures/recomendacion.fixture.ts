import type { RecomendacionVista } from '../model/recomendacion'
/** FIXTURE: no es un dato real de sesión. Transcripción de C27 en docs/api-contract.md, ejemplo ready.
 * Solo tarjeta aislada: no representa un turno ready válido ni genera recomendaciones. */
export const RECOMENDACION_DOCUMENTADA: RecomendacionVista & { __fixture: true } = {
  __fixture: true, id: 'C27', nombre: 'Desarrollo de Software', tipo: 'Programa técnico', area: 'Tecnología',
  duracionAnios: 3, pensionMin: 0, pensionMax: 900, fuente: 'oficial_manantial', estadoEconomico: 'publica_o_beca',
  viabilidad: 'Viable en institución pública o beca (S/ 0); el rango privado llega a S/ 900, por encima de tu presupuesto de S/ 800.',
  afinidades: ['programar', 'crear aplicaciones', 'Matemática (AD)'],
  razon: 'Convierte tu interés por los videojuegos y la lógica en desarrollo real de software en 3 años.',
  familia: {
    inversion: 'S/ 0 (público/beca) hasta S/ 900/mes referencial',
    requisitos: 'Secundaria completa; evaluación de ingreso',
    salidas: ['Programación', 'Soporte de aplicaciones', 'Pruebas de software'],
    consejo: 'Permite inserción laboral temprana sin endeudamiento largo.',
  },
}
