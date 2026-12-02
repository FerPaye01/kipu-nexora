import { PATRON_CODIGO_RETORNO } from '../gateway/httpGateway'

/**
 * Validación local del código de retorno con el patrón EXACTO del contrato (`^[A-HJ-NP-Z2-9]{6}$`).
 * Solo se normaliza lo inequívoco (espacios exteriores y minúsculas). Los mensajes nunca incluyen el código.
 */
export type CodigoValidado = { ok: true; codigo: string } | { ok: false; motivo: string }

export function validarCodigoRetorno(texto: string): CodigoValidado {
  const codigo = texto.trim().toUpperCase()
  if (codigo === '') return { ok: false, motivo: 'Escribe tu código de retorno.' }
  if (codigo.length !== 6) return { ok: false, motivo: 'El código tiene exactamente 6 caracteres.' }
  if (!PATRON_CODIGO_RETORNO.test(codigo)) {
    return { ok: false, motivo: 'Usa solo letras (sin I ni O) y números del 2 al 9.' }
  }
  return { ok: true, codigo }
}
