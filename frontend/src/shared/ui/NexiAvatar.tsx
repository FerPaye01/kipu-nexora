import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Hand, HeartHandshake, MessageCircle, Search, Sparkles, PartyPopper } from 'lucide-react'

type NexiState = 'bienvenida' | 'conversación' | 'análisis' | 'descubrimiento' | 'celebración' | 'acompañamiento'
const icons = { bienvenida: Hand, conversación: MessageCircle, análisis: Search, descubrimiento: Sparkles, celebración: PartyPopper, acompañamiento: HeartHandshake }
export function NexiAvatar({ state, visual }: { state: NexiState; visual?: ReactNode }) {
  const reduce = useReducedMotion()
  const Icon = icons[state]
  return (
    <figure className="flex flex-col items-center gap-3">
      <motion.div key={state} initial={reduce ? false : { opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }} transition={{ duration: reduce ? 0 : 0.25 }}
        aria-hidden="true" className="flex size-20 items-center justify-center rounded-xl bg-brand-accent text-brand-accent-foreground">
        {visual ?? <Icon className="size-9" />}
      </motion.div>
      <figcaption className="text-center text-sm"><span className="font-semibold">NEXI · {state}</span><span className="block text-xs text-muted">Placeholder reemplazable</span></figcaption>
    </figure>
  )
}
