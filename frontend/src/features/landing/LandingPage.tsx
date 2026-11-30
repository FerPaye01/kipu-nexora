import { useEffect, type ReactNode } from 'react'
import { Button, Card } from '@heroui/react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowDown, ArrowRight, Compass, Database, HeartHandshake, Lightbulb, Map as MapIcon, MessageCircle, ShieldCheck, Sparkles, UsersRound } from 'lucide-react'
import { ThemeSelector } from '@/shared/ui/ThemeSelector'
import type { NexiManifest } from '@/shared/assets/nexi/nexi-assets'
import { COMPROMISOS_PRIVACIDAD } from '@/shared/content/compromisos'
import { AndeanPattern } from './AndeanPattern'
import { HeroNexi } from './HeroNexi'

type Props = { onStart?: () => void; manifest?: NexiManifest }

const nav = [['#como-funciona', 'Cómo funciona'], ['#beneficios', 'Beneficios'], ['#familia', 'Familia'], ['#privacidad', 'Privacidad']] as const

const steps = [
  { icon: Lightbulb, title: 'Conócete', text: 'Responde preguntas breves sobre lo que te interesa y cómo te gusta aprender, conversando con NEXI.' },
  { icon: Compass, title: 'Explora', text: 'Compara al menos tres opciones de carrera, cada una con el porqué de su aparición.' },
  { icon: MapIcon, title: 'Proyecta', text: 'Revisa información de cada camino con su fuente indicada. Si un dato no está disponible, te lo decimos.' },
]

const benefits = [
  { icon: Sparkles, title: 'Siempre tres o más opciones', text: 'Nunca una única respuesta. Comparas caminos y entiendes por qué aparecen, para decidir con más claridad.', wide: true },
  { icon: Database, title: 'Datos con origen', text: 'Cada dato indica de dónde viene. Sin cifras inventadas.' },
  { icon: MessageCircle, title: 'Conversación con NEXI', text: 'Un acompañante que pregunta con calma y te explica sin juzgar.' },
  { icon: MapIcon, title: 'Pensado para el Perú', text: 'Para estudiantes de 4.º y 5.º de secundaria y sus familias.' },
]


function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }} transition={{ duration: 0.4, delay, ease: 'easeOut' }}>
      {children}
    </motion.div>
  )
}

/** CTA hacia el onboarding: solo se habilita cuando existe el flujo (sin enlaces muertos ni simulaciones). */
function StartButton({ onStart, noteId }: { onStart?: () => void; noteId: string }) {
  return (
    <div className="flex flex-col gap-2">
      <Button size="lg" className="rounded-full px-8 font-semibold" isDisabled={!onStart} onPress={onStart} aria-describedby={onStart ? undefined : noteId}>
        Empezar a explorar <ArrowRight aria-hidden="true" />
      </Button>
      {!onStart && <p id={noteId} className="text-xs text-foreground/80">El recorrido guiado se habilita en la próxima fase.</p>}
    </div>
  )
}

export function LandingPage({ onStart, manifest }: Props) {
  const reduce = useReducedMotion()
  // Al volver desde otra vista (p. ej. «Salir» del onboarding), lleva al ancla pedida o al inicio.
  useEffect(() => {
    const target = window.location.hash.length > 1 ? document.getElementById(window.location.hash.slice(1)) : null
    if (target) target.scrollIntoView()
    else window.scrollTo?.(0, 0)
  }, [])
  const enter = (delay: number) => reduce ? {} : { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay, ease: 'easeOut' as const } }
  return (
    <div className="min-h-svh bg-background text-foreground">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:p-4">Saltar al contenido</a>

      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <a href="#inicio" className="flex min-h-11 items-center gap-2 font-display text-lg font-bold tracking-tight">
            <Sparkles aria-hidden="true" className="size-5 text-primary" /> NEXORA AI
          </a>
          <nav aria-label="Secciones" className="hidden md:block">
            <ul className="flex gap-1">
              {nav.map(([href, label]) => (
                <li key={href}><a href={href} className="flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-foreground/80 transition-colors hover:bg-surface/60 hover:text-foreground">{label}</a></li>
              ))}
            </ul>
          </nav>
          <ThemeSelector compact />
        </div>
      </header>

      <main id="contenido" tabIndex={-1}>
        <section id="inicio" aria-labelledby="hero-title" className="hero-gradient relative flex min-h-svh items-center overflow-hidden">
          <AndeanPattern className="opacity-[0.07]" />
          <div className="relative mx-auto grid w-full max-w-7xl items-center gap-10 px-4 pb-16 pt-28 sm:px-8 lg:grid-cols-2 lg:gap-6">
            <div className="max-w-xl">
              <motion.p {...enter(0)} className="mb-5 inline-flex items-center gap-2 rounded-full bg-surface/70 px-4 py-2 text-sm font-semibold text-primary backdrop-blur">
                <Compass aria-hidden="true" className="size-4" /> Orientación vocacional para 4.º y 5.º de secundaria
              </motion.p>
              <motion.h1 {...enter(0.1)} id="hero-title" className="text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl xl:text-7xl">
                Tu futuro no se adivina. <span className="text-primary">Se explora.</span>
              </motion.h1>
              <motion.p {...enter(0.2)} className="mt-6 text-lg leading-relaxed text-foreground/80 sm:text-xl">
                NEXORA AI te ayuda a conocerte, comparar al menos tres caminos y entender el porqué de cada uno. Orienta, no decide: tú eliges.
              </motion.p>
              <motion.div {...enter(0.3)} className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-start">
                <StartButton onStart={onStart} noteId="cta-hero-nota" />
                <a href="#como-funciona" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-border-strong bg-surface/50 px-7 font-semibold backdrop-blur transition-colors hover:bg-surface">
                  Ver cómo funciona <ArrowDown aria-hidden="true" className="size-4" />
                </a>
              </motion.div>
              <motion.p {...enter(0.4)} className="mt-6 flex items-center gap-2 text-sm text-foreground/80">
                <ShieldCheck aria-hidden="true" className="size-4 text-primary" /> Sin registro y sin datos personales.
              </motion.p>
            </div>
            <HeroNexi manifest={manifest} />
          </div>
        </section>

        <section id="como-funciona" aria-labelledby="como-title" className="scroll-mt-4 px-4 py-20 sm:px-8 sm:py-28">
          <div className="mx-auto max-w-6xl">
            <Reveal className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-wider text-primary">Cómo funciona</p>
              <h2 id="como-title" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Tres pasos, a tu ritmo</h2>
            </Reveal>
            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {steps.map(({ icon: Icon, title, text }, index) => (
                <li key={title}>
                  <Reveal delay={index * 0.1} className="h-full">
                    <Card className="h-full border border-border bg-surface p-6 sm:p-8">
                      <div className="flex items-center gap-3">
                        <span aria-hidden="true" className="flex size-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground"><Icon className="size-6" /></span>
                        <span className="text-sm font-semibold text-muted">Paso {index + 1}</span>
                      </div>
                      <h3 className="mt-5 text-xl font-bold">{title}</h3>
                      <p className="mt-2 leading-relaxed text-muted">{text}</p>
                    </Card>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="beneficios" aria-labelledby="beneficios-title" className="scroll-mt-4 bg-surface px-4 py-20 sm:px-8 sm:py-28">
          <div className="mx-auto max-w-6xl">
            <Reveal className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-wider text-primary">Beneficios</p>
              <h2 id="beneficios-title" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Claridad para elegir, sin presión</h2>
            </Reveal>
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:grid-rows-2">
              {benefits.map(({ icon: Icon, title, text, wide }, index) => (
                <li key={title} className={wide ? 'sm:col-span-2 lg:col-span-1 lg:row-span-2' : ''}>
                  <Reveal delay={index * 0.08} className="h-full">
                    <div className={'relative h-full overflow-hidden rounded-xl p-6 sm:p-8 ' + (wide ? 'hero-gradient' : 'border border-border bg-background')}>
                      {wide && <AndeanPattern className="opacity-[0.06]" />}
                      <div className="relative">
                        <Icon aria-hidden="true" className="size-8 text-primary" />
                        <h3 className={'mt-4 font-bold ' + (wide ? 'text-2xl sm:text-3xl' : 'text-xl')}>{title}</h3>
                        <p className={'mt-2 leading-relaxed ' + (wide ? 'text-lg text-foreground/80' : 'text-muted')}>{text}</p>
                      </div>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="familia" aria-labelledby="familia-title" className="scroll-mt-4 px-4 py-20 sm:px-8 sm:py-28">
          <Reveal className="mx-auto grid max-w-6xl items-center gap-10 rounded-xl bg-brand-accent p-8 text-brand-accent-foreground sm:p-12 lg:grid-cols-[1fr_auto]">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wider">
                Modo Familia <span className="rounded-full border border-current px-3 py-0.5 text-xs normal-case tracking-normal">En desarrollo</span>
              </p>
              <h2 id="familia-title" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Una conversación en casa, no un veredicto</h2>
              <p className="mt-4 text-lg leading-relaxed">
                Tu familia podrá revisar contigo las mismas opciones de tu sesión para acompañarte con información clara, sin decidir por ti.
              </p>
            </div>
            <UsersRound aria-hidden="true" className="hidden size-28 lg:block" strokeWidth={1.25} />
          </Reveal>
        </section>

        <section id="privacidad" aria-labelledby="privacidad-title" className="scroll-mt-4 bg-surface px-4 py-20 sm:px-8 sm:py-28">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-2">
            <Reveal>
              <p className="text-sm font-semibold uppercase tracking-wider text-primary">Privacidad y autonomía</p>
              <h2 id="privacidad-title" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Tus datos y tu decisión te pertenecen</h2>
              <p className="mt-4 leading-relaxed text-muted">NEXORA AI está en desarrollo; su utilidad está por validarse con un piloto.</p>
            </Reveal>
            <Reveal delay={0.1}>
              <ul className="space-y-4">
                {COMPROMISOS_PRIVACIDAD.map(item => (
                  <li key={item} className="flex gap-3 rounded-lg border border-border bg-background p-4 leading-relaxed">
                    <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" /> {item}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>

        <section aria-labelledby="cta-title" className="hero-gradient relative overflow-hidden px-4 py-20 sm:px-8 sm:py-28">
          <AndeanPattern className="opacity-[0.06]" />
          <Reveal className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
            <HeartHandshake aria-hidden="true" className="size-10 text-primary" />
            <h2 id="cta-title" className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">Tu camino empieza explorando</h2>
            <p className="mt-4 text-lg text-foreground/80">Conócete, compara opciones y conversa en familia. Tú decides.</p>
            <div className="mt-8"><StartButton onStart={onStart} noteId="cta-final-nota" /></div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-border px-4 py-10 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p><span className="font-semibold text-foreground">NEXORA AI</span> · Un proyecto de KIPU LABS · HACK[CIS] UNI 2026</p>
          <div className="flex flex-wrap items-center gap-4">
            <a href="#inicio" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Volver arriba</a>
            {import.meta.env.DEV && <a href="#catalogo" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Catálogo (desarrollo)</a>}
          </div>
        </div>
      </footer>
    </div>
  )
}
