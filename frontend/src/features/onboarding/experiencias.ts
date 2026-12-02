import type { Modo } from './routes'

/** Etiquetas y códigos de `S0_modo`. Habilitar un modo familiar exige cerrar su fase (07/08), no solo cambiar `disponible`. */
export const EXPERIENCIAS: readonly { modo: Modo; etiqueta: string; descripcion: string; disponible: boolean }[] = [
  { modo: 'solo', etiqueta: 'Solo yo', descripcion: 'Exploras a tu ritmo, con NEXI como acompañante.', disponible: true },
  { modo: 'familia_vivo', etiqueta: 'Con mi familia, ahora', descripcion: 'Próximamente: Modo Familia en desarrollo.', disponible: false },
  { modo: 'familia_diferida', etiqueta: 'Yo ahora y mi familia después', descripcion: 'Próximamente: requiere código de retorno y persistencia.', disponible: false },
]
