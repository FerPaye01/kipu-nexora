/**
 * «Conecta la solución»: lógica pura del tablero (sin React).
 * El estudiante traza un camino de nodos adyacentes desde el inicio hasta la meta, evitando obstáculos.
 * No hay puntaje, tiempo ni penalización: solo validación de conexiones y detección de llegada.
 */
export type TipoNodo = 'inicio' | 'meta' | 'normal' | 'bloqueado'
export type Nodo = { id: string; fila: number; col: number; tipo: TipoNodo }
export type Tablero = { id: string; titulo: string; filas: number; cols: number; nodos: Nodo[]; aristas: [string, string][] }
export type Direccion = 'arriba' | 'abajo' | 'izquierda' | 'derecha'

export type Rechazo = 'bloqueado' | 'no_adyacente' | 'repetido' | 'terminado' | 'desconocido'
export type ResultadoConexion = { ok: true; camino: string[] } | { ok: false; motivo: Rechazo }

const idDe = (fila: number, col: number) => `${fila}-${col}`
const clave = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

/**
 * Construye un tablero desde un mapa de texto: `S` inicio, `M` meta, `.` normal, `#` obstáculo, espacio = sin nodo.
 * Las aristas unen vecinos ortogonales; `quitar` y `extra` ajustan el grafo (por ejemplo, diagonales).
 */
export function crearTablero(id: string, titulo: string, mapa: string[], ajustes: { quitar?: [string, string][]; extra?: [string, string][] } = {}): Tablero {
  const tipos: Record<string, TipoNodo> = { S: 'inicio', M: 'meta', '.': 'normal', '#': 'bloqueado' }
  const nodos: Nodo[] = []
  mapa.forEach((linea, fila) => [...linea].forEach((c, col) => { const tipo = tipos[c]; if (tipo) nodos.push({ id: idDe(fila, col), fila, col, tipo }) }))
  const existe = new Set(nodos.map(n => n.id))
  const quitar = new Set((ajustes.quitar ?? []).map(([a, b]) => clave(a, b)))
  const aristas: [string, string][] = []
  for (const n of nodos) {
    for (const vecino of [idDe(n.fila, n.col + 1), idDe(n.fila + 1, n.col)]) {
      if (existe.has(vecino) && !quitar.has(clave(n.id, vecino))) aristas.push([n.id, vecino])
    }
  }
  for (const [a, b] of ajustes.extra ?? []) if (existe.has(a) && existe.has(b)) aristas.push([a, b])
  return { id, titulo, filas: mapa.length, cols: Math.max(...mapa.map(l => l.length)), nodos, aristas }
}

export const nodo = (t: Tablero, id: string) => t.nodos.find(n => n.id === id)
export const inicio = (t: Tablero) => t.nodos.find(n => n.tipo === 'inicio')!.id
export const meta = (t: Tablero) => t.nodos.find(n => n.tipo === 'meta')!.id

export function adyacentes(t: Tablero, id: string): string[] {
  return t.aristas.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : []))
}
export const conectados = (t: Tablero, a: string, b: string) => adyacentes(t, a).includes(b)

export const caminoInicial = (t: Tablero) => [inicio(t)]
export const esVictoria = (t: Tablero, camino: string[]) => camino.at(-1) === meta(t)

/** Valida y aplica una conexión desde el último nodo del camino. */
export function conectar(t: Tablero, camino: string[], destino: string): ResultadoConexion {
  const n = nodo(t, destino)
  if (!n) return { ok: false, motivo: 'desconocido' }
  if (esVictoria(t, camino)) return { ok: false, motivo: 'terminado' }
  if (n.tipo === 'bloqueado') return { ok: false, motivo: 'bloqueado' }
  if (camino.includes(destino)) return { ok: false, motivo: 'repetido' }
  if (!conectados(t, camino.at(-1)!, destino)) return { ok: false, motivo: 'no_adyacente' }
  return { ok: true, camino: [...camino, destino] }
}

export const deshacer = (camino: string[]) => (camino.length > 1 ? camino.slice(0, -1) : camino)

/** Nodos a los que se puede conectar ahora (se resaltan como pista visual y en la etiqueta accesible). */
export function disponibles(t: Tablero, camino: string[]): string[] {
  if (esVictoria(t, camino)) return []
  return adyacentes(t, camino.at(-1)!).filter(id => conectar(t, camino, id).ok)
}

/** Todos los caminos simples de inicio a meta (para verificar que el tablero es resoluble y tiene alternativas). */
export function caminosSolucion(t: Tablero, limite = 50): string[][] {
  const soluciones: string[][] = []
  const recorrer = (camino: string[]) => {
    if (soluciones.length >= limite) return
    if (esVictoria(t, camino)) { soluciones.push(camino); return }
    for (const siguiente of disponibles(t, camino)) recorrer([...camino, siguiente])
  }
  recorrer(caminoInicial(t))
  return soluciones
}

/** Movimiento del foco con flechas: nodo más cercano en esa dirección (prioriza la misma fila o columna). */
export function vecinoEnDireccion(t: Tablero, id: string, dir: Direccion): string | null {
  const o = nodo(t, id)
  if (!o) return null
  const [df, dc] = { arriba: [-1, 0], abajo: [1, 0], izquierda: [0, -1], derecha: [0, 1] }[dir]
  const candidatos = t.nodos.filter(n => (df !== 0 ? Math.sign(n.fila - o.fila) === df : Math.sign(n.col - o.col) === dc))
  if (candidatos.length === 0) return null
  const costo = (n: Nodo) => df !== 0
    ? Math.abs(n.fila - o.fila) * 10 + Math.abs(n.col - o.col) * 11
    : Math.abs(n.col - o.col) * 10 + Math.abs(n.fila - o.fila) * 11
  return candidatos.reduce((mejor, n) => (costo(n) < costo(mejor) ? n : mejor)).id
}

/** Tableros del reto (contenido ficticio). Cada uno es resoluble y tiene más de un camino (verificado en pruebas). */
export const TABLEROS: Tablero[] = [
  crearTablero('t1', 'Primer circuito', [
    'S...',
    '.#..',
    '...M',
  ]),
  crearTablero('t2', 'Rodeo', [
    'S.#..',
    '...#.',
    '#...M',
  ], { quitar: [['0-1', '1-1']] }),
  crearTablero('t3', 'Atajos', [
    'S..#.',
    '##...',
    '..#.#',
    '....M',
  ], { extra: [['1-2', '2-3'], ['2-1', '3-2']] }),
]
