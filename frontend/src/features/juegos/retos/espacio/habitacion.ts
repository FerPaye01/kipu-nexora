/**
 * «Diseña tu espacio»: lógica pura de la habitación (sin React).
 * El estudiante ubica muebles en una cuadrícula sin salirse, sin superponerlos y dejando libre la entrada.
 * No hay puntaje ni solución «correcta»: cualquier distribución válida completa la habitación.
 */
export type TipoMueble = 'cama' | 'escritorio' | 'estante' | 'silla' | 'planta' | 'sofa' | 'mesa' | 'lampara'
export type Mueble = { id: string; nombre: string; tipo: TipoMueble; ancho: number; alto: number }
export type Celda = { fila: number; col: number }
export type Colocacion = { muebleId: string; fila: number; col: number; rotado: boolean }
export type Habitacion = {
  id: string
  titulo: string
  cols: number
  filas: number
  /** Puerta en el borde y celdas interiores que deben quedar despejadas. */
  entrada: { lado: 'arriba' | 'abajo' | 'izquierda' | 'derecha'; celdas: Celda[] }
  muebles: Mueble[]
}
export type Distribucion = Record<string, Colocacion>
export type Rechazo = 'fuera' | 'superpone' | 'entrada' | 'desconocido'
export type Resultado = { ok: true; distribucion: Distribucion } | { ok: false; motivo: Rechazo; conflicto?: string }

export const mueble = (h: Habitacion, id: string) => h.muebles.find(m => m.id === id)

export function dimensiones(m: Mueble, rotado: boolean) {
  return rotado ? { ancho: m.alto, alto: m.ancho } : { ancho: m.ancho, alto: m.alto }
}

export function celdasDe(m: Mueble, c: Pick<Colocacion, 'fila' | 'col' | 'rotado'>): Celda[] {
  const { ancho, alto } = dimensiones(m, c.rotado)
  const celdas: Celda[] = []
  for (let f = 0; f < alto; f++) for (let k = 0; k < ancho; k++) celdas.push({ fila: c.fila + f, col: c.col + k })
  return celdas
}

const misma = (a: Celda, b: Celda) => a.fila === b.fila && a.col === b.col

/** Valida una colocación frente a límites, entrada y el resto de muebles (ignora la posición previa del mismo mueble). */
export function validar(h: Habitacion, d: Distribucion, c: Colocacion): Resultado {
  const m = mueble(h, c.muebleId)
  if (!m) return { ok: false, motivo: 'desconocido' }
  const celdas = celdasDe(m, c)
  if (celdas.some(x => x.fila < 0 || x.col < 0 || x.fila >= h.filas || x.col >= h.cols)) return { ok: false, motivo: 'fuera' }
  if (celdas.some(x => h.entrada.celdas.some(e => misma(e, x)))) return { ok: false, motivo: 'entrada' }
  for (const otra of Object.values(d)) {
    if (otra.muebleId === c.muebleId) continue
    const om = mueble(h, otra.muebleId)!
    if (celdasDe(om, otra).some(o => celdas.some(x => misma(o, x)))) return { ok: false, motivo: 'superpone', conflicto: om.nombre }
  }
  return { ok: true, distribucion: { ...d, [c.muebleId]: c } }
}

/** Colocar o mover (si ya estaba colocado) un mueble. */
export const colocar = (h: Habitacion, d: Distribucion, c: Colocacion) => validar(h, d, c)

/** Girar 90° en su lugar (misma esquina superior izquierda). */
export function rotar(h: Habitacion, d: Distribucion, muebleId: string): Resultado {
  const actual = d[muebleId]
  if (!actual) return { ok: false, motivo: 'desconocido' }
  return validar(h, d, { ...actual, rotado: !actual.rotado })
}

export function retirar(d: Distribucion, muebleId: string): Distribucion {
  const copia = { ...d }
  delete copia[muebleId]
  return copia
}

export const completa = (h: Habitacion, d: Distribucion) => h.muebles.every(m => d[m.id] !== undefined)

/** Cuenta distribuciones completas válidas (con límite) por búsqueda con retroceso. */
export function contarSoluciones(h: Habitacion, limite = 2): number {
  let total = 0
  const ordenados = [...h.muebles].sort((a, b) => b.ancho * b.alto - a.ancho * a.alto)
  const buscar = (i: number, d: Distribucion) => {
    if (total >= limite) return
    if (i === ordenados.length) { total++; return }
    const m = ordenados[i]!
    for (const rotado of m.ancho === m.alto ? [false] : [false, true]) {
      for (let fila = 0; fila < h.filas; fila++) for (let col = 0; col < h.cols; col++) {
        const r = validar(h, d, { muebleId: m.id, fila, col, rotado })
        if (r.ok) buscar(i + 1, r.distribucion)
        if (total >= limite) return
      }
    }
  }
  buscar(0, {})
  return total
}

/** Habitaciones del reto (contenido ficticio). Ambas tienen varias distribuciones válidas (verificado en pruebas). */
export const HABITACIONES: Habitacion[] = [
  {
    id: 'h1', titulo: 'Tu cuarto', cols: 6, filas: 5,
    entrada: { lado: 'abajo', celdas: [{ fila: 4, col: 2 }, { fila: 3, col: 2 }] },
    muebles: [
      { id: 'cama', nombre: 'Cama', tipo: 'cama', ancho: 2, alto: 3 },
      { id: 'escritorio', nombre: 'Escritorio', tipo: 'escritorio', ancho: 2, alto: 1 },
      { id: 'estante', nombre: 'Estante', tipo: 'estante', ancho: 1, alto: 2 },
      { id: 'silla', nombre: 'Silla', tipo: 'silla', ancho: 1, alto: 1 },
      { id: 'planta', nombre: 'Planta', tipo: 'planta', ancho: 1, alto: 1 },
    ],
  },
  {
    id: 'h2', titulo: 'Sala de estudio compartida', cols: 7, filas: 5,
    entrada: { lado: 'izquierda', celdas: [{ fila: 2, col: 0 }, { fila: 2, col: 1 }] },
    muebles: [
      { id: 'mesa', nombre: 'Mesa grande', tipo: 'mesa', ancho: 3, alto: 2 },
      { id: 'sofa', nombre: 'Sofá', tipo: 'sofa', ancho: 3, alto: 1 },
      { id: 'estante2', nombre: 'Librero', tipo: 'estante', ancho: 1, alto: 3 },
      { id: 'lampara', nombre: 'Lámpara', tipo: 'lampara', ancho: 1, alto: 1 },
      { id: 'planta2', nombre: 'Planta', tipo: 'planta', ancho: 1, alto: 1 },
    ],
  },
]
