import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button, ProgressBar, Label } from '@heroui/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight, Check, Info, LogOut, ShieldCheck, Sparkles } from 'lucide-react'
import { navigate, useHash } from '@/shared/navigation/hash'
import { COMPROMISOS_PRIVACIDAD } from '@/shared/content/compromisos'
import { NexiAvatar } from '@/shared/ui/NexiAvatar'
import { ThemeSelector } from '@/shared/ui/ThemeSelector'
import type { NexiState } from '@/shared/assets/nexi/nexi-assets'
import { AndeanPattern } from '@/features/landing/AndeanPattern'
import { ExperienceSelector } from './ExperienceSelector'
import { EXPERIENCIAS } from './experiencias'
import { STEPS, isOnboardingHash, parseStep, previousStep, resolveStep, stepHash, type InicioOrientacion, type OnboardingState, type Step } from './routes'
import { clearState, loadState, saveState } from './storage'

type Props = { onComplete?: (inicio: InicioOrientacion) => void }

const STEP_META: Record<Step, { title: string; nexi: NexiState; message: string }> = {
  bienvenida: { title: 'Te damos la bienvenida a NEXORA', nexi: 'bienvenida', message: '¡Hola! Soy NEXI. Te acompaño a descubrir caminos posibles. Tú decides.' },
  privacidad: { title: 'Privacidad y autonomía', nexi: 'acompañamiento', message: 'Antes de empezar, quiero que sepas cómo cuidamos tu información.' },
  experiencia: { title: 'Elige tu experiencia', nexi: 'conversación', message: '¿Cómo te gustaría explorar hoy?' },
  comenzar: { title: 'Todo listo para comenzar', nexi: 'descubrimiento', message: 'Cuando empecemos, iremos paso a paso y a tu ritmo.' },
}
const LANDING_TITLE = 'NEXORA AI · Orientación vocacional'

function Panel({ step, children }: { step: Step; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const reduce = useReducedMotion()
  useEffect(() => { heading.current?.focus() }, [])
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      exit={reduce ? undefined : { opacity: 0, y: -8 }} transition={{ duration: reduce ? 0 : 0.25 }}>
      <h1 ref={heading} tabIndex={-1} className="text-3xl font-bold tracking-tight outline-none sm:text-4xl">{STEP_META[step].title}</h1>
      <div className="mt-6">{children}</div>
    </motion.div>
  )
}

function Actions({ children }: { children: ReactNode }) {
  return <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-start sm:justify-between">{children}</div>
}

export function OnboardingPage({ onComplete }: Props) {
  const hash = useHash()
  const reduce = useReducedMotion()
  // Estado restaurado de sessionStorage (validado); si no hay o no es válido, se empieza de cero.
  const [state, setState] = useState<OnboardingState>(loadState)
  const step = resolveStep(hash, state)
  const index = STEPS.indexOf(step)
  const meta = STEP_META[step]

  useEffect(() => {
    // Solo corrige hashes del onboarding: al salir (#inicio) no debe redirigir de vuelta.
    if (isOnboardingHash(hash) && parseStep(hash) !== step) navigate(stepHash(step), { replace: true })
  }, [hash, step])
  useEffect(() => {
    document.title = `Paso ${index + 1} de ${STEPS.length} · ${meta.title} · NEXORA AI`
    window.scrollTo?.(0, 0)
  }, [index, meta.title])
  useEffect(() => () => { document.title = LANDING_TITLE }, [])
  useEffect(() => { saveState(state) }, [state])

  /** Salir: borra el estado y vuelve a la Landing. */
  const exit = () => { clearState(); navigate('#inicio') }

  const goNext = (next: Step) => navigate(stepHash(next), { state: { nxPrev: step } })
  const goBack = () => {
    const prev = previousStep(step)
    if (!prev) return exit()
    const historyState = window.history.state as { nxPrev?: Step } | null
    if (historyState?.nxPrev === prev) window.history.back()
    else navigate(stepHash(prev), { replace: true })
  }
  const back = (label: string) => (
    <Button variant="outline" className="rounded-full" onPress={goBack}><ArrowLeft aria-hidden="true" /> {label}</Button>
  )
  const elegido = EXPERIENCIAS.find(e => e.modo === state.modo)

  return (
    <div className="hero-gradient relative min-h-svh overflow-hidden text-foreground">
      <div aria-hidden="true" className="absolute inset-0 bg-background/40" />
      <AndeanPattern className="opacity-[0.05]" />
      <a href="#contenido-onboarding" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:p-4">Saltar al contenido</a>

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-8">
        <a href="#inicio" onClick={clearState} className="flex min-h-11 items-center gap-2 font-display text-lg font-bold tracking-tight">
          <Sparkles aria-hidden="true" className="size-5 text-primary" /> NEXORA AI
        </a>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="rounded-full" onPress={exit}><LogOut aria-hidden="true" /> Salir</Button>
          <ThemeSelector compact />
        </div>
      </header>

      <main id="contenido-onboarding" className="relative z-10 mx-auto max-w-6xl px-4 pb-16 sm:px-8">
        <ProgressBar value={((index + 1) / STEPS.length) * 100} className="mx-auto max-w-xl">
          <Label>Paso {index + 1} de {STEPS.length}</Label>
          <ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track>
        </ProgressBar>

        <div className="mt-8 grid items-center gap-8 lg:mt-12 lg:grid-cols-[2fr_3fr] lg:gap-12">
          <div className="flex flex-col items-center gap-4 text-center">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={meta.nexi} initial={reduce ? false : { opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
                exit={reduce ? undefined : { opacity: 0, scale: 0.96 }} transition={{ duration: reduce ? 0 : 0.25 }}>
                <NexiAvatar state={meta.nexi} size="lg" caption={false} />
              </motion.div>
            </AnimatePresence>
            <p className="max-w-xs rounded-xl rounded-tl-sm bg-surface/90 p-4 text-left text-sm leading-snug shadow-soft backdrop-blur">
              <span className="block font-semibold text-primary">NEXI</span>{meta.message}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-surface/90 p-6 shadow-soft backdrop-blur sm:p-10">
            <AnimatePresence mode="wait" initial={false}>
              <Panel key={step} step={step}>
                {step === 'bienvenida' && <>
                  <p className="text-lg leading-relaxed text-muted">NEXORA AI es un orientador vocacional para estudiantes de 4.º y 5.º de secundaria.</p>
                  <ul className="mt-6 space-y-3">
                    {['Responderás preguntas breves, a tu ritmo.', 'Verás al menos tres opciones, cada una con su porqué.', 'Puedes salir cuando quieras.'].map(item => (
                      <li key={item} className="flex gap-3 leading-relaxed"><Check aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" /> {item}</li>
                    ))}
                  </ul>
                  <Actions>
                    {back('Volver al inicio')}
                    <Button size="lg" className="rounded-full px-8 font-semibold" onPress={() => goNext('privacidad')}>Continuar <ArrowRight aria-hidden="true" /></Button>
                  </Actions>
                </>}

                {step === 'privacidad' && <>
                  <ul className="space-y-3">
                    {COMPROMISOS_PRIVACIDAD.map(item => (
                      <li key={item} className="flex gap-3 leading-relaxed"><ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" /> {item}</li>
                    ))}
                  </ul>
                  <p className="mt-6 flex gap-3 rounded-lg border border-border bg-background p-4 text-sm leading-relaxed">
                    <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
                    <span>Este resumen es informativo. Al iniciar la orientación, NEXI te mostrará el aviso formal de privacidad para que lo confirmes allí.</span>
                  </p>
                  <Actions>
                    {back('Atrás')}
                    <Button size="lg" className="rounded-full px-8 font-semibold" onPress={() => { setState(s => ({ ...s, privacidadVista: true })); goNext('experiencia') }}>
                      Entendido, continuar <ArrowRight aria-hidden="true" />
                    </Button>
                  </Actions>
                </>}

                {step === 'experiencia' && <>
                  <ExperienceSelector value={state.modo} onChange={modo => setState(s => ({ ...s, modo }))} hintId="experiencia-hint" />
                  {!state.modo && <p id="experiencia-hint" className="mt-3 text-sm text-muted">Elige cómo quieres explorar para continuar.</p>}
                  <Actions>
                    {back('Atrás')}
                    <Button size="lg" className="rounded-full px-8 font-semibold" isDisabled={!state.modo} onPress={() => goNext('comenzar')}
                      aria-describedby={state.modo ? undefined : 'experiencia-hint'}>
                      Continuar <ArrowRight aria-hidden="true" />
                    </Button>
                  </Actions>
                </>}

                {step === 'comenzar' && <>
                  <p className="rounded-lg bg-secondary p-4 text-secondary-foreground">
                    <span className="block text-sm">Experiencia elegida</span>
                    <span className="text-lg font-semibold">{elegido?.etiqueta}</span>
                  </p>
                  <p className="mt-6 leading-relaxed text-muted">NEXI te hará preguntas breves y te mostrará al menos tres opciones con su porqué. Puedes salir cuando quieras.</p>
                  <Actions>
                    {back('Cambiar experiencia')}
                    <div className="flex flex-col gap-2 sm:items-end">
                      <Button size="lg" className="rounded-full px-8 font-semibold" isDisabled={!onComplete}
                        onPress={() => { if (state.modo && onComplete) { clearState(); onComplete({ modo: state.modo }) } }} aria-describedby={onComplete ? undefined : 'comenzar-nota'}>
                        Comenzar orientación <ArrowRight aria-hidden="true" />
                      </Button>
                      {!onComplete && <p id="comenzar-nota" className="text-xs text-muted">La orientación se habilita en la próxima fase.</p>}
                    </div>
                  </Actions>
                </>}
              </Panel>
            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  )
}
