import { configDesdeEntorno } from '@/shared/api/config'
import { HttpGateway } from './httpGateway'
import type { OrientationGateway } from './OrientationGateway'

/**
 * Gateway de producción: el HttpGateway real con el origen de `VITE_API_BASE_URL` (pública, sin secretos).
 * Si la variable falta o no es válida, devuelve null: «Comenzar orientación» queda deshabilitado.
 * Retomar con código no se ofrece en público (ver `ocultarCodigoRetorno`).
 * Nunca devuelve el FixtureGateway ni datos de demostración. Leer la configuración no hace peticiones.
 */
export function gatewayProduccion(): OrientationGateway | null {
  const config = configDesdeEntorno()
  return config.ok ? HttpGateway.desdeOrigen(config.origen, { ocultarCodigoRetorno: true }) : null
}
