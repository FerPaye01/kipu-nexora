import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { TURNOS_FIXTURE } from './fixtures/preguntas.fixture'
import { TIPOS_PREGUNTA, type PreguntaVista, type TipoPregunta } from './model/vista'
import { QuestionRenderer } from './questions/QuestionRenderer'
import { OrientationShell } from './ui/OrientationShell'

const pregunta = (tipo: TipoPregunta) => TURNOS_FIXTURE[tipo].pregunta!
const enviar = () => screen.getByRole('button', { name: /^Enviar/ })
const isDisabled = (el: HTMLElement) => el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true'

function setup(tipo: TipoPregunta) {
  const onAnswer = vi.fn()
  const user = userEvent.setup()
  render(<QuestionRenderer pregunta={pregunta(tipo)} onAnswer={onAnswer} carrerasFeedback={TURNOS_FIXTURE[tipo].carrerasFeedback} />)
  return { onAnswer, user }
}
const answered = (fn: ReturnType<typeof vi.fn>) => fn.mock.calls[0]![0]

describe('Fixtures', () => {
  it('cubren los nueve tipos y están marcados como fixture', () => {
    expect(Object.keys(TURNOS_FIXTURE).sort()).toEqual([...TIPOS_PREGUNTA].sort())
    for (const turno of Object.values(TURNOS_FIXTURE)) expect(turno.__fixture).toBe(true)
  })
})

describe('Renderizadores', () => {
  it('opcion_unica (S0_aviso): requiere elección, sin «Saltar», foco en el encabezado', async () => {
    const { onAnswer, user } = setup('opcion_unica')
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2 }))
    expect(isDisabled(enviar())).toBe(true)
    expect(screen.queryByRole('button', { name: 'Saltar' })).toBeNull()
    await user.click(screen.getByRole('radio', { name: /Entendido, empecemos/ }))
    await user.click(enviar())
    expect(answered(onAnswer)).toMatchObject({ preguntaId: 'S0_aviso', codigos: ['entendido'], omitida: false })
  })

  it('rango_presupuesto: envía un código de rango', async () => {
    const { onAnswer, user } = setup('rango_presupuesto')
    await user.click(screen.getByRole('radio', { name: /Entre S\/ 700 y S\/ 1,200/ }))
    await user.click(enviar())
    expect(answered(onAnswer).codigos).toEqual(['700_1200'])
  })

  it('opcion_multiple: respeta mínimo y máximo, ordena según opciones y permite saltar', async () => {
    const { onAnswer, user } = setup('opcion_multiple')
    expect(isDisabled(enviar())).toBe(true)
    await user.click(screen.getByRole('checkbox', { name: /Mi familia quiere otra cosa/ }))
    await user.click(screen.getByRole('checkbox', { name: /No sé qué me gusta/ }))
    expect((screen.getByRole('checkbox', { name: /Me da miedo equivocarme/ }) as HTMLInputElement).disabled).toBe(true)
    expect(screen.getByText('2 de 2 elegidas')).toBeTruthy()
    await user.click(enviar())
    expect(answered(onAnswer).codigos).toEqual(['no_se_que_me_gusta', 'familia_otra_cosa'])
  })

  it('opcion_multiple: «Saltar» envía códigos vacíos y marca omitida', async () => {
    const { onAnswer, user } = setup('opcion_multiple')
    await user.click(screen.getByRole('button', { name: 'Saltar' }))
    expect(answered(onAnswer)).toMatchObject({ codigos: [], omitida: true })
  })

  it('escala_5: envía el código del punto', async () => {
    const { onAnswer, user } = setup('escala_5')
    await user.click(screen.getByRole('radio', { name: /Bastante capaz/ }))
    await user.click(enviar())
    expect(answered(onAnswer).codigos).toEqual(['4'])
  })

  it('notas_cursos: exige los siete cursos y envía `valor`', async () => {
    const { onAnswer, user } = setup('notas_cursos')
    const cursos = pregunta('notas_cursos').opciones
    for (const [i, curso] of cursos.entries()) {
      expect(isDisabled(enviar())).toBe(true)
      await user.click(within(screen.getByRole('group', { name: curso.etiqueta })).getByRole('radio', { name: i === 0 ? 'AD' : 'No sé' }))
    }
    await user.click(enviar())
    const r = answered(onAnswer)
    expect(r.valor).toMatchObject({ matematica: 'AD', ingles: 'no_se' })
    expect(Object.keys(r.valor)).toHaveLength(7)
    expect(r.codigos).toEqual([])
  })

  it('dilema: sin preselección, con «Me da igual»', async () => {
    const { onAnswer, user } = setup('dilema')
    const radios = screen.getAllByRole('radio') as HTMLInputElement[]
    expect(radios).toHaveLength(3)
    expect(radios.some(r => r.checked)).toBe(false)
    await user.click(screen.getByRole('radio', { name: 'Me da igual' }))
    await user.click(enviar())
    expect(answered(onAnswer).codigos).toEqual(['igual'])
  })

  it('texto_corto: aviso Zero-PII, límite de 500, sin espacios vacíos y se envía como message', async () => {
    const { onAnswer, user } = setup('texto_corto')
    const box = screen.getByRole('textbox', { name: 'Tu respuesta' })
    expect(box.getAttribute('maxLength')).toBe('500')
    expect(screen.getByText(/No escribas nombres, DNI/)).toBeTruthy()
    await user.type(box, '   ')
    expect(isDisabled(enviar())).toBe(true)
    await user.clear(box)
    await user.type(box, 'Me gusta dibujar')
    await user.click(enviar())
    expect(answered(onAnswer)).toMatchObject({ message: 'Me gusta dibujar', codigos: [] })
  })

  it('feedback: exige carrera salvo «Listo, sigamos»', async () => {
    const { onAnswer, user } = setup('feedback')
    await user.click(screen.getByRole('radio', { name: 'Me interesa' }))
    expect(isDisabled(enviar())).toBe(true)
    await user.click(screen.getByRole('radio', { name: 'Desarrollo de Software' }))
    await user.click(enviar())
    expect(answered(onAnswer)).toMatchObject({ codigos: ['me_interesa'], careerId: 'C27' })
  })

  it('feedback: «Listo, sigamos» envía career_id nulo', async () => {
    const { onAnswer, user } = setup('feedback')
    // Acción aparte de los motivos: envía directamente, sin elegir carrera ni pulsar «Enviar».
    expect(screen.queryByRole('radio', { name: /Listo, sigamos/ })).toBeNull()
    await user.click(screen.getByRole('button', { name: /Listo, sigamos/ }))
    expect(answered(onAnswer)).toMatchObject({ codigos: ['continuar'], careerId: null })
  })

  it('tipo desconocido: error controlado', () => {
    const malo = { ...pregunta('opcion_unica'), tipo: 'ranking' } as unknown as PreguntaVista
    render(<QuestionRenderer pregunta={malo} onAnswer={vi.fn()} />)
    expect(screen.getByRole('alert').textContent).toMatch(/no se puede mostrar/)
  })
})

describe('Swipe', () => {
  it('botones, teclado y deshacer; envía en el orden de opciones', async () => {
    const { onAnswer, user } = setup('swipe')
    const total = pregunta('swipe').opciones.length
    expect(await screen.findByText(`Tarjeta 1 de ${total}`)).toBeTruthy()
    expect(isDisabled(enviar())).toBe(true)
    await user.click(screen.getByRole('button', { name: /Me gusta/ })) // Tecnología
    await user.click(screen.getByRole('button', { name: /Paso/ })) // Programar
    screen.getByRole('group', { name: /^Trabajar con datos/ }).focus()
    await user.keyboard('{ArrowRight}') // Trabajar con datos
    expect(screen.getByText('Te gusta: Trabajar con datos')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /^Deshacer$/ }))
    expect(screen.getByText(`Tarjeta 3 de ${total}`)).toBeTruthy()
    for (let i = 3; i <= total; i++) await user.click(screen.getByRole('button', { name: /Paso/ }))
    expect(screen.getByText(`Te gustaron 1 de ${total}.`)).toBeTruthy()
    await user.click(enviar())
    expect(answered(onAnswer).codigos).toEqual(['tecnologia'])
  })

  it('modo lista equivalente, y se puede enviar sin elegir ninguna', async () => {
    const { onAnswer, user } = setup('swipe')
    await user.click(await screen.findByRole('button', { name: /Ver todas como lista/ }))
    await user.click(enviar())
    expect(answered(onAnswer).codigos).toEqual([])
    onAnswer.mockClear()
    await user.click(screen.getByRole('checkbox', { name: /Diseñar/ }))
    await user.click(screen.getByRole('checkbox', { name: /Programar/ }))
    await user.click(enviar())
    expect(answered(onAnswer).codigos).toEqual(['programar', 'diseno'])
  })
})

describe('Interfaz de orientación', () => {
  it('muestra etapa actual y completitud solo si hay dato', () => {
    const { unmount } = render(<OrientationShell turno={TURNOS_FIXTURE.opcion_multiple} mensajes={[]} onAnswer={vi.fn()} />)
    expect(screen.getByText('Contexto').getAttribute('aria-current')).toBe('step')
    expect(screen.getByRole('progressbar')).toBeTruthy()
    unmount()
    render(<OrientationShell turno={TURNOS_FIXTURE.dilema} mensajes={[]} onAnswer={vi.fn()} />)
    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(screen.getByText(/Información reunida: sin dato/)).toBeTruthy()
  })

  it('registro de conversación con role=log', () => {
    render(<OrientationShell turno={TURNOS_FIXTURE.escala_5} onAnswer={vi.fn()}
      mensajes={[{ id: '1', emisor: 'nexi', texto: 'Hola' }, { id: '2', emisor: 'user', texto: 'Muy capaz' }]} />)
    const log = screen.getByRole('log')
    expect(log.getAttribute('aria-live')).toBe('polite')
    expect(within(log).getByText('Muy capaz')).toBeTruthy()
  })

  it.each(['light', 'dark'])('sin violaciones estructurales de axe en tema %s', async theme => {
    document.documentElement.dataset.theme = theme
    for (const tipo of ['opcion_multiple', 'notas_cursos', 'dilema', 'texto_corto', 'feedback'] as const) {
      const { container, unmount } = render(<OrientationShell turno={TURNOS_FIXTURE[tipo]} mensajes={[]} onAnswer={vi.fn()} />)
      const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
      expect(result.violations.map(v => `${tipo}:${v.id}`)).toEqual([])
      unmount()
    }
  })
})
