/**
 * Frontera de validación en tiempo de ejecución (04.4.4) para datos EXTERNOS recibidos por HTTP.
 * Los tipos generados (`tipos.ts`) no validan JSON: cada validador recibe `unknown`, comprueba el contrato
 * OpenAPI (`contracts/d301f24/openapi.json`) y construye un objeto NUEVO solo con los campos contractuales.
 * Los validadores se declaran contra los tipos generados para que TypeScript detecte divergencias.
 * Sin `any` ni afirmaciones de tipo. Los errores informan la ruta del campo, nunca su valor.
 */
import type { components } from './tipos'

type Contrato = components['schemas']

export type Resultado<T> = { ok: true; valor: T } | { ok: false; ruta: string; motivo: string }
export type Validador<T> = (valor: unknown, ruta: string) => Resultado<T>

const bien = <T>(valor: T): Resultado<T> => ({ ok: true, valor })
const mal = (ruta: string, motivo: string): Resultado<never> => ({ ok: false, ruta: ruta || '(raíz)', motivo })
const esRegistro = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

// ── Primitivos ──────────────────────────────────────────────────────────────

export function cadena(opciones: { max?: number; min?: number; patron?: RegExp } = {}): Validador<string> {
  return (v, ruta) => {
    if (typeof v !== 'string') return mal(ruta, 'se esperaba texto')
    if (opciones.min !== undefined && v.length < opciones.min) return mal(ruta, `longitud menor que ${opciones.min}`)
    if (opciones.max !== undefined && v.length > opciones.max) return mal(ruta, `longitud mayor que ${opciones.max}`)
    if (opciones.patron && !opciones.patron.test(v)) return mal(ruta, 'formato no válido')
    return bien(v)
  }
}

export function entero(opciones: { min?: number; max?: number } = {}): Validador<number> {
  return (v, ruta) => {
    if (typeof v !== 'number' || !Number.isInteger(v)) return mal(ruta, 'se esperaba un entero')
    if (opciones.min !== undefined && v < opciones.min) return mal(ruta, `menor que ${opciones.min}`)
    if (opciones.max !== undefined && v > opciones.max) return mal(ruta, `mayor que ${opciones.max}`)
    return bien(v)
  }
}

export const booleano: Validador<boolean> = (v, ruta) => (typeof v === 'boolean' ? bien(v) : mal(ruta, 'se esperaba booleano'))

export function enumeracion<const T extends string>(valores: readonly T[]): Validador<T> {
  return (v, ruta) => {
    const encontrado = valores.find(x => x === v)
    return encontrado === undefined ? mal(ruta, 'valor fuera de la enumeración') : bien(encontrado)
  }
}

export function nulable<T>(validador: Validador<T>): Validador<T | null> {
  return (v, ruta) => (v === null ? bien(null) : validador(v, ruta))
}

export function arreglo<T>(item: Validador<T>, opciones: { max?: number } = {}): Validador<T[]> {
  return (v, ruta) => {
    if (!Array.isArray(v)) return mal(ruta, 'se esperaba una lista')
    if (opciones.max !== undefined && v.length > opciones.max) return mal(ruta, `más de ${opciones.max} elementos`)
    const salida: T[] = []
    for (const [i, x] of v.entries()) {
      const r = item(x, `${ruta}[${i}]`)
      if (!r.ok) return r
      salida.push(r.valor)
    }
    return bien(salida)
  }
}

/** Diccionario de claves arbitrarias (p. ej. `Perfil.notas`, curso → nota). */
export function diccionario<T>(valor: Validador<T>): Validador<Record<string, T>> {
  return (v, ruta) => {
    if (!esRegistro(v)) return mal(ruta, 'se esperaba un objeto')
    const salida: Record<string, T> = {}
    for (const [clave, x] of Object.entries(v)) {
      const r = valor(x, `${ruta}.${clave}`)
      if (!r.ok) return r
      salida[clave] = r.valor
    }
    return bien(salida)
  }
}

type Forma = Record<string, Validador<unknown>>
type Tipo<V> = V extends Validador<infer T> ? T : never
type Construido<R extends Forma, O extends Forma> = { [K in keyof R]: Tipo<R[K]> } & { [K in keyof O]?: Tipo<O[K]> }

/**
 * Objeto con propiedades requeridas y opcionales. Construye un objeto nuevo solo con esas claves.
 * `estricto` rechaza claves desconocidas (esquemas con `additionalProperties: false`); si no, se descartan.
 */
export function objeto<R extends Forma, O extends Forma = Record<never, Validador<unknown>>>(
  requeridas: R, opcionales?: O, opciones: { estricto?: boolean } = {},
): Validador<Construido<R, O>> {
  return (v, ruta) => {
    if (!esRegistro(v)) return mal(ruta, 'se esperaba un objeto')
    if (opciones.estricto) {
      const permitidas = new Set([...Object.keys(requeridas), ...Object.keys(opcionales ?? {})])
      const extra = Object.keys(v).find(k => !permitidas.has(k))
      if (extra !== undefined) return mal(`${ruta}.${extra}`, 'propiedad no contractual')
    }
    const salida: Record<string, unknown> = {}
    for (const [clave, validador] of Object.entries(requeridas)) {
      if (!Object.hasOwn(v, clave)) return mal(`${ruta}.${clave}`, 'propiedad obligatoria ausente')
      const r = validador(v[clave], `${ruta}.${clave}`)
      if (!r.ok) return r
      salida[clave] = r.valor
    }
    for (const [clave, validador] of Object.entries(opcionales ?? {})) {
      if (!Object.hasOwn(v, clave)) continue
      const r = validador(v[clave], `${ruta}.${clave}`)
      if (!r.ok) return r
      salida[clave] = r.valor
    }
    return bien(salida as Construido<R, O>) // única conversión: cada clave fue validada arriba contra su validador
  }
}

// ── Esquemas del contrato v0.2 (d301f24) ─────────────────────────────────────

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const NOTA = enumeracion(['AD', 'A', 'B', 'C'])

export const vSalud: Validador<Contrato['Salud']> = objeto({
  estado: enumeracion(['ok']), contrato: cadena(), carreras: entero(), banco: cadena(), proveedor_ia: cadena(),
})

export const vPerfil: Validador<Contrato['Perfil']> = objeto({}, {
  edad: nulable(entero({ min: 13, max: 19 })),
  grado: nulable(enumeracion(['4.° de secundaria', '5.° de secundaria'])),
  intereses: arreglo(cadena({ max: 40 }), { max: 10 }),
  fortalezas: arreglo(cadena({ max: 40 }), { max: 10 }),
  notas: diccionario(NOTA),
  presupuesto_mensual_soles: nulable(entero({ min: 0, max: 10000 })),
  preferencia: cadena({ max: 120 }),
  preocupacion: cadena({ max: 120 }),
}, { estricto: true })

export const vPerfilDemo: Validador<Contrato['PerfilDemo']> = objeto({
  id: cadena(), edad: entero(), grado: cadena(), ciudad: cadena(),
  intereses: arreglo(cadena()), fortalezas: arreglo(cadena()), notas: diccionario(NOTA),
  presupuesto_mensual_soles: entero(), preferencia: cadena(), preocupacion: cadena(),
})
export const vPerfiles: Validador<Contrato['PerfilDemo'][]> = arreglo(vPerfilDemo)

const vOpcion: Validador<Contrato['Opcion']> = objeto(
  { codigo: cadena(), etiqueta: cadena() },
  { descripcion: nulable(cadena()), requiere_carrera: booleano },
)

export const vPregunta: Validador<Contrato['Pregunta']> = objeto({
  id: cadena(),
  tipo: enumeracion(['opcion_unica', 'opcion_multiple', 'escala_5', 'rango_presupuesto', 'notas_cursos', 'dilema', 'texto_corto', 'feedback', 'swipe']),
  texto: cadena(),
  opciones: arreglo(vOpcion),
  min_selecciones: entero({ min: 0 }),
  max_selecciones: entero({ min: 0 }),
  permite_saltar: booleano,
  permite_texto: booleano,
}, { ayuda: nulable(cadena()) })

const vResumenFamilia: Validador<Contrato['ResumenFamilia']> = objeto({
  inversion_estimada: cadena(), requisitos: cadena(), salidas_laborales: arreglo(cadena()), alerta_o_consejo: cadena(),
})

export const vRecomendacion: Validador<Contrato['Recomendacion']> = objeto({
  career_id: cadena(), nombre: cadena(), tipo: cadena(), area: cadena(),
  duracion_anios: entero(), pension_min_soles: entero(), pension_max_soles: entero(),
  origen_dato: enumeracion(['oficial_manantial', 'ampliado_kipu']),
  estado_economico: enumeracion(['privada_alcanzable', 'publica_o_beca', 'sin_ruta_publica']),
  viabilidad_economica: cadena(), afinidades_detectadas: arreglo(cadena()), por_que_encaja_estudiante: cadena(),
  resumen_familia: vResumenFamilia,
})

const vAviso: Validador<Contrato['Aviso']> = objeto(
  { texto: cadena(), lineas: arreglo(objeto({ nombre: cadena(), descripcion: cadena() })) },
  { tipo: enumeracion(['riesgo']) },
)

export const vTurnoRespuesta: Validador<Contrato['TurnoRespuesta']> = objeto({
  session_id: cadena({ patron: UUID_V4 }),
  status: enumeracion(['questioning', 'ready']),
  estado: enumeracion(['S0', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8']),
  profile_completeness: entero({ min: 0, max: 100 }),
  updated_profile: vPerfil,
  agent_message: cadena(),
  pregunta: nulable(vPregunta),
  quick_replies: arreglo(cadena()),
  recommendations: arreglo(vRecomendacion),
  family_comparison_note: nulable(cadena()),
  aviso: nulable(vAviso),
  codigo_retorno: nulable(cadena()),
})

/**
 * Error contractual. `detalle` es un objeto libre en el contrato: aquí SOLO se conservan los datos necesarios
 * (`pregunta_pendiente` del 409 y `campos` del 422), sin copiar el resto del cuerpo.
 *
 * Extensión explícita (backend 6f275ba, `docs/ejemplos/error-409.json`): el 409 `pregunta_desfasada` incluye
 * `detalle.turno`, el `TurnoRespuesta` vigente completo. El OpenAPI (servido y versionado) NO lo describe:
 * `ErrorDetalle.detalle` sigue siendo un objeto libre. Se acepta solo si valida íntegro como `TurnoRespuesta` y su
 * pregunta coincide con `pregunta_pendiente`; si no, se descarta y el 409 se trata como antes (sin recuperación).
 */
export type DetalleSeguro = { preguntaPendiente?: string; campos?: { campo: string; motivo: string }[]; turno?: Contrato['TurnoRespuesta'] }
export type ErrorContractual = { codigo: string; mensaje: string; detalle: DetalleSeguro }

const vCampos = arreglo(objeto({ campo: cadena({ max: 200 }), motivo: cadena({ max: 300 }) }), { max: 50 })

export const vErrorRespuesta: Validador<ErrorContractual> = (v, ruta) => {
  const base = objeto({ error: objeto({ codigo: cadena({ max: 80 }), mensaje: cadena({ max: 500 }) }) })(v, ruta)
  if (!base.ok) return base
  const detalle: DetalleSeguro = {}
  const crudo = esRegistro(v) && esRegistro(v.error) ? v.error.detalle : undefined
  if (crudo !== undefined && !esRegistro(crudo)) return mal(`${ruta}.error.detalle`, 'se esperaba un objeto')
  if (esRegistro(crudo)) {
    const pendiente = cadena({ max: 60, patron: /^(S[0-8]|R)_[a-z0-9_]{1,40}$/ })(crudo.pregunta_pendiente, '')
    if (pendiente.ok) detalle.preguntaPendiente = pendiente.valor
    const campos = vCampos(crudo.campos, '')
    if (campos.ok) detalle.campos = campos.valor
    if (base.valor.error.codigo === 'pregunta_desfasada' && crudo.turno !== undefined && detalle.preguntaPendiente) {
      const turno = vTurnoRespuesta(crudo.turno, '')
      if (turno.ok && turno.valor.pregunta?.id === detalle.preguntaPendiente) detalle.turno = turno.valor
    }
  }
  return bien({ codigo: base.valor.error.codigo, mensaje: base.valor.error.mensaje, detalle })
}
