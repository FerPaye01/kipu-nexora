/** 04.4.6.1–04.4.6.2 · Reanudación con código de retorno y restauración del estado devuelto por el backend. */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import aviso from '../../../contracts/d301f24/examples/turno-aviso-riesgo.json'
import retorno from '../../../contracts/d301f24/examples/turno-codigo-retorno.json'
import { HttpGateway } from './gateway/httpGateway'
import { GatewayError } from './gateway/OrientationGateway'
import { validarCodigoRetorno } from './model/retorno'
import { respuesta } from './questions/validacion'
import OrientationPage from './OrientationPage'
import { RetomarForm } from './ui/RetomarForm'

const ORIGEN = 'http://127.0.0.1:8000'
const CODIGO = retorno.codigo_retorno! // «EZFNXV», entregado por el backend en el ejemplo oficial
const json = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: { 'Content-Type': 'application/json' } })
const errorHttp = (status: number, codigo: string) => json({ error: { codigo, mensaje: `Mensaje ${codigo}`, detalle: {} } }, status)

function servidor(...respuestas: (Response | Error | (() => Promise<Response>))[]) {
  const cola = [...respuestas]
  const fetchMock = vi.fn<typeof fetch>(() => {
    const r = cola.shift()
    if (!r) return Promise.reject(new Error('Sin respuesta programada'))
    if (r instanceof Error) return Promise.reject(r)
    return typeof r === 'function' ? r() : Promise.resolve(r)
  })
  return { fetchMock, cuerpos: () => fetchMock.mock.calls.map(([, i]) => JSON.parse(String(i?.body)) as Record<string, unknown>) }
}
const gatewayRetomar = (s: ReturnType<typeof servidor>, codigo = CODIGO) => HttpGateway.desdeOrigen(ORIGEN, { fetch: s.fetchMock, inicioRetomar: { codigo } })
async function errorDe(p: Promise<unknown>) {
  try { await p } catch (e) { if (e instanceof GatewayError) return e.detalle; throw e }
  throw new Error('Se esperaba GatewayError')
}

beforeAll(async () => {
  await Promise.all([import('./ui/ResultadosPanel'), import('@/features/perfil/ui/PerfilPanel')])
}, 60_000)
afterEach(() => { vi.restoreAllMocks() })

describe('Código de retorno: validación local', () => {
  it.each([['K7M2QX', 'K7M2QX'], ['  k7m2qx ', 'K7M2QX'], ['EZFNXV', 'EZFNXV']])('acepta %s', (entrada, codigo) => {
    expect(validarCodigoRetorno(entrada)).toEqual({ ok: true, codigo })
  })
  it.each(['', 'K7M2Q', 'K7M2QXX', 'K7M2Q0', 'K7M2Q1', 'IOIOIO', 'K7-M2Q', 'K7M2Q!'])('rechaza «%s» sin repetir el código en el mensaje', entrada => {
    const r = validarCodigoRetorno(entrada)
    expect(r.ok).toBe(false)
    if (!r.ok && entrada.trim()) expect(r.motivo).not.toContain(entrada.trim().toUpperCase())
  })
})

describe('Formulario de reanudación', () => {
  it('etiqueta accesible, error de formato y envío único con teclado', async () => {
    const onRetomar = vi.fn()
    const user = userEvent.setup()
    render(<RetomarForm onRetomar={onRetomar} />)
    const campo = screen.getByRole('textbox', { name: 'Código de retorno' })
    await user.type(campo, 'K7M2Q0{Enter}')
    expect(screen.getByText('Usa solo letras (sin I ni O) y números del 2 al 9.')).toBeTruthy()
    expect(onRetomar).not.toHaveBeenCalled()
    await user.clear(campo)
    await user.type(campo, 'k7m2qx{Enter}')
    await user.keyboard('{Enter}')
    expect(onRetomar).toHaveBeenCalledOnce()
    expect(onRetomar).toHaveBeenCalledWith('K7M2QX')
    const boton = screen.getByRole('button', { name: /Retomando/ })
    expect(boton.hasAttribute('disabled') || boton.getAttribute('aria-disabled') === 'true').toBe(true)
  })
})

describe('Gateway: reanudación', () => {
  it('serializa { codigo_retorno } en POST /resume y restaura sesión, pregunta, perfil, resultados y código', async () => {
    const s = servidor(json(retorno))
    const r = await gatewayRetomar(s).iniciar('solo', new AbortController().signal)
    expect(s.fetchMock.mock.calls[0]![0]).toBe(`${ORIGEN}/api/v1/orientation/resume`)
    expect(s.cuerpos()).toEqual([{ codigo_retorno: CODIGO }])
    expect(r.sessionId).toBe(retorno.session_id)
    expect(r.turno).toMatchObject({ status: 'ready', etapa: 'S7', codigoRetorno: CODIGO })
    expect(r.turno.pregunta?.id).toBe('S7_certeza_post')
    expect(r.turno.recomendaciones).toHaveLength(3)
    expect(r.turno.perfil).not.toBeNull()
  })

  it('continúa con el session_id reanudado y la pregunta restaurada', async () => {
    const s = servidor(json(retorno), json(retorno))
    const g = gatewayRetomar(s)
    const { sessionId, turno } = await g.iniciar('solo', new AbortController().signal)
    await g.responder(sessionId, respuesta(turno.pregunta!, { codigos: ['4'] }), new AbortController().signal)
    expect(s.cuerpos()[1]).toEqual({ session_id: retorno.session_id, respuesta: { pregunta_id: 'S7_certeza_post', codigos: ['4'] } })
  })

  it('código con formato inválido: no se envía', async () => {
    const s = servidor(json(retorno))
    expect(await errorDe(gatewayRetomar(s, 'k7m2q0').iniciar('solo', new AbortController().signal))).toMatchObject({ tipo: 'validacion' })
    expect(s.fetchMock).not.toHaveBeenCalled()
  })

  it('404: código no encontrado, sin afirmar que venció por sí solo y sin exponer el código', async () => {
    const s = servidor(errorHttp(404, 'codigo_no_encontrado'))
    const e = await errorDe(gatewayRetomar(s).iniciar('solo', new AbortController().signal))
    expect(e).toEqual({ tipo: 'codigo_no_encontrado' })
    expect(JSON.stringify(e)).not.toContain(CODIGO)
  })

  it.each([
    ['fallo de red', new TypeError('Failed to fetch')],
    ['409 por conflicto', errorHttp(409, 'pregunta_desfasada')],
    ['HTTP 500', errorHttp(500, 'interno')],
    ['200 fuera de contrato', json({ ...retorno, estado: 'S9' })],
  ])('%s: reanudación incierta, un único intento', async (_, fallo) => {
    const s = servidor(fallo)
    expect(await errorDe(gatewayRetomar(s).iniciar('solo', new AbortController().signal))).toEqual({ tipo: 'reanudacion_incierta' })
    expect(s.fetchMock).toHaveBeenCalledOnce()
  })

  it('429: demasiadas solicitudes', async () => {
    expect(await errorDe(gatewayRetomar(servidor(errorHttp(429, 'demasiadas_solicitudes'))).iniciar('solo', new AbortController().signal)))
      .toMatchObject({ tipo: 'demasiadas_solicitudes' })
  })
})

describe('Restauración a través del controlador (OrientationPage)', () => {
  const montar = (s: ReturnType<typeof servidor>, onSalir = vi.fn()) => {
    // user-event instala su propio portapapeles en `navigator`: se crea antes de espiarlo.
    const user = userEvent.setup()
    render(<OrientationPage gateway={gatewayRetomar(s)} modo="solo" onSalir={onSalir} />)
    return { onSalir, user }
  }

  it('restaura solo lo devuelto: pregunta, resultados, perfil y código; sin historial ni declaraciones inventadas', async () => {
    const { user } = montar(servidor(json(retorno)))
    const escribir = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined)
    await screen.findByRole('tablist', {}, { timeout: 5000 })
    await screen.findByRole('heading', { level: 2, name: 'Caminos para explorar' }, { timeout: 5000 })
    await act(async () => { await new Promise(r => setTimeout(r, 0)) }) // efectos de foco de llegada aplicados
    expect(screen.getByRole('heading', { level: 2, name: retorno.pregunta!.texto })).toBeTruthy()
    expect(within(screen.getByRole('log')).getAllByText(/./).length).toBe(2) // una burbuja de NEXI: etiqueta + texto
    expect(screen.getByLabelText('Código de retorno').textContent).toBe(CODIGO)
    await user.click(screen.getByRole('button', { name: /Copiar código/ }))
    expect(escribir).toHaveBeenCalledWith(CODIGO)
    expect(screen.getByText('Código copiado.')).toBeTruthy()
    await user.click(screen.getByRole('tab', { name: 'Tu perfil' }))
    const prioridades = (await screen.findByRole('heading', { level: 4, name: 'Prioridades' }, { timeout: 5000 })).closest('section')!
    expect(within(prioridades).getByText('Aún no lo compartiste.')).toBeTruthy()
  })

  it('si no se puede copiar, pide anotarlo', async () => {
    const { user } = montar(servidor(json(retorno)))
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denegado'))
    await user.click(await screen.findByRole('button', { name: /Copiar código/ }, { timeout: 5000 }))
    expect(screen.getByText(/anótalo en un lugar seguro/)).toBeTruthy()
  })

  it('aviso de seguridad restaurado: prioridad del aviso y sin pestañas', async () => {
    montar(servidor(json(aviso)))
    await screen.findByText(aviso.aviso!.texto)
    expect(screen.queryByRole('tablist')).toBeNull()
  })

  it('404: panel con «Volver», sin reintento automático ni manual', async () => {
    const s = servidor(errorHttp(404, 'codigo_no_encontrado'))
    const { user, onSalir } = montar(s)
    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toMatch(/no existe o ya venció/)
    expect(within(alerta).queryByRole('button', { name: /Reintentar/ })).toBeNull()
    await user.click(within(alerta).getByRole('button', { name: /Volver/ }))
    expect(onSalir).toHaveBeenCalledOnce()
    expect(s.fetchMock).toHaveBeenCalledOnce()
  })

  it('reanudación incierta: solo reintento manual con el mismo código', async () => {
    const s = servidor(new TypeError('Failed to fetch'), json(retorno))
    const { user } = montar(s)
    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toMatch(/No pudimos confirmar la reanudación/)
    expect(s.fetchMock).toHaveBeenCalledOnce()
    await user.click(within(alerta).getByRole('button', { name: /Reintentar/ }))
    await screen.findByRole('tablist', {}, { timeout: 5000 })
    expect(s.cuerpos()).toEqual([{ codigo_retorno: CODIGO }, { codigo_retorno: CODIGO }])
  })

  it('respuesta tardía: al desmontar durante la reanudación se cancela y no altera nada', async () => {
    let señal: AbortSignal | undefined
    const s = servidor(() => new Promise<Response>(() => {}))
    s.fetchMock.mockImplementationOnce((_u, init) => { señal = init?.signal ?? undefined; return new Promise<Response>(() => {}) })
    const errores = vi.spyOn(console, 'error')
    const { unmount } = render(<OrientationPage gateway={gatewayRetomar(s)} modo="solo" onSalir={vi.fn()} />)
    await waitFor(() => expect(señal).toBeDefined())
    unmount()
    await act(async () => { await new Promise(r => setTimeout(r, 0)) })
    expect(señal!.aborted).toBe(true)
    expect(errores).not.toHaveBeenCalled()
  })
})
