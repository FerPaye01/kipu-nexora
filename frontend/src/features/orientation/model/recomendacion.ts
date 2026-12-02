/** Modelo de presentación interno; no es un DTO ni un contrato escrito a mano. */
export type RecomendacionVista = {
  id: string
  nombre?: string | null
  tipo?: string | null
  area?: string | null
  duracionAnios?: number | null
  pensionMin?: number | null
  pensionMax?: number | null
  fuente?: string | null
  estadoEconomico?: 'privada_alcanzable' | 'publica_o_beca' | 'sin_ruta_publica' | null
  viabilidad?: string | null
  afinidades?: string[] | null
  razon?: string | null
  familia?: {
    inversion?: string | null
    requisitos?: string | null
    salidas?: string[] | null
    consejo?: string | null
  } | null
}
export const dato = (value?: string | null) => value?.trim() || 'Dato no disponible'
export const numeroValido = (value?: number | null): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0
export const estadosEconomicos = {
  privada_alcanzable: 'Privada alcanzable',
  publica_o_beca: 'Pública o beca',
  sin_ruta_publica: 'Sin ruta pública',
}
