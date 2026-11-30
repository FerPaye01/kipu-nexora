import { FlaskConical, Sparkles } from 'lucide-react'
import { ThemeSelector } from '@/shared/ui/ThemeSelector'
import { AndeanPattern } from '@/features/landing/AndeanPattern'
import { ChallengesHub } from '../ChallengesHub'

/** SOLO DESARROLLO (#/dev/retos). NEXI Challenges es una propuesta; los tres retos están pendientes. */
export default function DevRetosPage() {
  return (
    <div className="hero-gradient relative min-h-svh overflow-hidden text-foreground">
      <div aria-hidden="true" className="absolute inset-0 bg-background/40" />
      <AndeanPattern className="opacity-[0.05]" />
      <div role="note" className="relative z-20 border-b border-warning bg-surface px-4 py-3 text-sm sm:px-8">
        <p className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
          <FlaskConical aria-hidden="true" className="size-4 text-warning" />
          <strong>Vista de desarrollo.</strong> NEXI Challenges es una propuesta pendiente de backend; los retos aún no están implementados.
        </p>
      </div>
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-8">
        <a href="#inicio" className="flex min-h-11 items-center gap-2 font-display text-lg font-bold tracking-tight">
          <Sparkles aria-hidden="true" className="size-5 text-primary" /> NEXORA AI
        </a>
        <ThemeSelector compact />
      </header>
      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-16 sm:px-8">
        <h1 className="mb-6 text-sm font-semibold uppercase tracking-wider text-primary">NEXI Challenges</h1>
        <div className="rounded-xl border border-border bg-surface/90 p-5 shadow-soft backdrop-blur sm:p-8">
          <ChallengesHub />
        </div>
      </main>
    </div>
  )
}
