/**
 * Configuración pública del cliente HTTP (04.4.4). `VITE_API_BASE_URL` es pública (CLAUDE.md): sin secretos.
 * Se acepta el origen con o sin `/api/v1`; las rutas del contrato ya incluyen ese prefijo, así que se elimina
 * de la base para no duplicarlo. Leer la configuración no hace peticiones.
 */
const PREFIJO = '/api/v1'

export type ConfigApi = { ok: true; origen: string } | { ok: false; motivo: string }

export function normalizarBaseUrl(cruda: string | undefined): ConfigApi {
  const texto = cruda?.trim()
  if (!texto) return { ok: false, motivo: 'VITE_API_BASE_URL no está definida.' }
  let url: URL
  try { url = new URL(texto) } catch { return { ok: false, motivo: 'VITE_API_BASE_URL no es una URL absoluta válida.' } }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return { ok: false, motivo: 'VITE_API_BASE_URL debe usar http o https.' }
  if (url.username || url.password) return { ok: false, motivo: 'VITE_API_BASE_URL no debe incluir credenciales.' }
  if (url.search || url.hash) return { ok: false, motivo: 'VITE_API_BASE_URL no debe incluir parámetros ni fragmentos.' }
  let ruta = url.pathname.replace(/\/+$/, '')
  if (ruta.endsWith(PREFIJO)) ruta = ruta.slice(0, -PREFIJO.length)
  return { ok: true, origen: `${url.origin}${ruta}` }
}

/** Une el origen normalizado con una ruta del contrato (`/api/v1/...`). */
export function construirUrl(origen: string, rutaContrato: string): string {
  if (!rutaContrato.startsWith(`${PREFIJO}/`)) throw new Error(`Ruta fuera del contrato: ${rutaContrato}`)
  return `${origen}${rutaContrato}`
}

/** Lectura bajo demanda de la variable de entorno (nunca al importar el módulo). */
export const configDesdeEntorno = (): ConfigApi => normalizarBaseUrl(import.meta.env.VITE_API_BASE_URL)
