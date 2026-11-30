import type { OrientationGateway } from './OrientationGateway'

/**
 * Gateway de producción. Devuelve null hasta 04.4 (HttpGateway con tipos generados de OpenAPI):
 * mientras sea null, «Comenzar orientación» sigue deshabilitado y no existe orientación en producción.
 * Nunca debe devolver el FixtureGateway.
 */
export function gatewayProduccion(): OrientationGateway | null {
  return null
}
