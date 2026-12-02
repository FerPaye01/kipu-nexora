/**
 * «Tu primer emprendimiento»: lógica económica pura (sin React). Dinero FICTICIO en soles enteros.
 * Simulación determinista: se vende el mínimo entre lo comprado y la demanda conocida.
 * No hay estrategia «correcta» ni puntaje: el resultado se muestra como resumen de decisiones.
 */
export type TipoProducto = 'jugo' | 'galletas' | 'fruta' | 'pulsera' | 'llavero' | 'stickers' | 'cuaderno' | 'tarjeta'
export type Producto = { id: string; nombre: string; tipo: TipoProducto; costo: number; precio: number; demanda: number }
export type Escenario = { id: string; titulo: string; descripcion: string; presupuesto: number; productos: Producto[] }
export type Pedido = Record<string, number>

export const MAX_UNIDADES = 99

export type ErrorPedido =
  | { tipo: 'no_entero'; productoId: string }
  | { tipo: 'negativo'; productoId: string }
  | { tipo: 'excede_unidades'; productoId: string }
  | { tipo: 'desconocido'; productoId: string }
  | { tipo: 'excede_presupuesto'; exceso: number }

export type LineaResultado = {
  productoId: string
  comprados: number
  vendidos: number
  sobrantes: number
  /** Demanda no atendida (personas que querían comprar y no hubo). */
  sinAtender: number
  inversion: number
  ingresos: number
}
export type ResultadoSimulacion = { lineas: LineaResultado[]; inversion: number; ingresos: number; saldoFinal: number; diferencia: number }

export const producto = (e: Escenario, id: string) => e.productos.find(p => p.id === id)

export function inversion(e: Escenario, pedido: Pedido): number {
  return Object.entries(pedido).reduce((total, [id, cantidad]) => total + (producto(e, id)?.costo ?? 0) * cantidad, 0)
}
export const disponible = (e: Escenario, pedido: Pedido) => e.presupuesto - inversion(e, pedido)

/** Cantidad máxima que aún se puede comprar de un producto con el presupuesto restante. */
export function maximoComprable(e: Escenario, pedido: Pedido, id: string): number {
  const p = producto(e, id)
  if (!p) return 0
  const resto = disponible(e, { ...pedido, [id]: 0 })
  return Math.min(MAX_UNIDADES, Math.floor(resto / p.costo))
}

/** Interpreta lo escrito en un campo de cantidad: solo enteros entre 0 y MAX_UNIDADES. */
export function leerCantidad(texto: string): { ok: true; valor: number } | { ok: false; motivo: 'no_entero' | 'negativo' | 'excede_unidades' } {
  const limpio = texto.trim()
  if (limpio === '') return { ok: true, valor: 0 }
  if (!/^-?\d+$/.test(limpio)) return { ok: false, motivo: 'no_entero' }
  const valor = Number(limpio)
  if (valor < 0) return { ok: false, motivo: 'negativo' }
  if (valor > MAX_UNIDADES) return { ok: false, motivo: 'excede_unidades' }
  return { ok: true, valor }
}

export function validarPedido(e: Escenario, pedido: Pedido): ErrorPedido[] {
  const errores: ErrorPedido[] = []
  for (const [id, cantidad] of Object.entries(pedido)) {
    if (!producto(e, id)) errores.push({ tipo: 'desconocido', productoId: id })
    else if (!Number.isInteger(cantidad)) errores.push({ tipo: 'no_entero', productoId: id })
    else if (cantidad < 0) errores.push({ tipo: 'negativo', productoId: id })
    else if (cantidad > MAX_UNIDADES) errores.push({ tipo: 'excede_unidades', productoId: id })
  }
  const exceso = inversion(e, pedido) - e.presupuesto
  if (exceso > 0) errores.push({ tipo: 'excede_presupuesto', exceso })
  return errores
}

export const totalUnidades = (pedido: Pedido) => Object.values(pedido).reduce((a, b) => a + b, 0)

/** Simulación determinista del día de ventas. Lanza error si el pedido no es válido. */
export function simular(e: Escenario, pedido: Pedido): ResultadoSimulacion {
  if (validarPedido(e, pedido).length > 0) throw new Error('Pedido inválido')
  const lineas = e.productos.map(p => {
    const comprados = pedido[p.id] ?? 0
    const vendidos = Math.min(comprados, p.demanda)
    return {
      productoId: p.id, comprados, vendidos, sobrantes: comprados - vendidos, sinAtender: Math.max(0, p.demanda - comprados),
      inversion: comprados * p.costo, ingresos: vendidos * p.precio,
    }
  })
  const inv = lineas.reduce((t, l) => t + l.inversion, 0)
  const ing = lineas.reduce((t, l) => t + l.ingresos, 0)
  return { lineas, inversion: inv, ingresos: ing, saldoFinal: e.presupuesto - inv + ing, diferencia: ing - inv }
}

/** Escenarios ficticios. Comprar toda la demanda supera el presupuesto: hay que elegir (verificado en pruebas). */
export const ESCENARIOS: Escenario[] = [
  {
    id: 'feria', titulo: 'Kiosco de la feria escolar', presupuesto: 100,
    descripcion: 'Tienes S/ 100 ficticios para abastecer un kiosco durante la feria. Ya sabes cuántas personas quieren cada producto.',
    productos: [
      { id: 'jugo', nombre: 'Jugo natural', tipo: 'jugo', costo: 2, precio: 4, demanda: 15 },
      { id: 'galletas', nombre: 'Galletas', tipo: 'galletas', costo: 1, precio: 2, demanda: 30 },
      { id: 'fruta', nombre: 'Fruta picada', tipo: 'fruta', costo: 3, precio: 5, demanda: 10 },
      { id: 'pulseras', nombre: 'Pulseras', tipo: 'pulsera', costo: 4, precio: 8, demanda: 5 },
    ],
  },
  {
    id: 'taller', titulo: 'Puesto de manualidades', presupuesto: 100,
    descripcion: 'Con S/ 100 ficticios preparas un puesto de manualidades para el día del arte. Cada producto tiene su propia demanda.',
    productos: [
      { id: 'llaveros', nombre: 'Llaveros', tipo: 'llavero', costo: 5, precio: 9, demanda: 8 },
      { id: 'stickers', nombre: 'Stickers', tipo: 'stickers', costo: 1, precio: 3, demanda: 25 },
      { id: 'cuadernos', nombre: 'Cuadernos decorados', tipo: 'cuaderno', costo: 6, precio: 12, demanda: 6 },
      { id: 'tarjetas', nombre: 'Tarjetas', tipo: 'tarjeta', costo: 2, precio: 4, demanda: 12 },
    ],
  },
]

const unidades = (n: number, nombre: string) => `${n} ${n === 1 ? 'unidad' : 'unidades'} de ${nombre.toLowerCase()}`

/** Relato neutral para NEXI: describe hechos de la simulación, sin calificar la estrategia. */
export function relato(e: Escenario, r: ResultadoSimulacion): string {
  const partes: string[] = []
  const agotados = r.lineas.filter(l => l.comprados > 0 && l.sinAtender > 0)
  const sobrantes = r.lineas.filter(l => l.sobrantes > 0)
  for (const l of agotados.slice(0, 2)) partes.push(`Se acabó: faltaron ${unidades(l.sinAtender, producto(e, l.productoId)!.nombre)}.`)
  for (const l of sobrantes.slice(0, 2)) partes.push(`Sobraron ${unidades(l.sobrantes, producto(e, l.productoId)!.nombre)}.`)
  if (partes.length === 0) partes.push('Vendiste todo lo que compraste.')
  partes.push('Hay muchas estrategias posibles; puedes probar otra.')
  return partes.join(' ')
}
