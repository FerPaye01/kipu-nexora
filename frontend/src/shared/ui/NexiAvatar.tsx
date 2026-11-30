import { useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Hand, HeartHandshake, MessageCircle, Search, Sparkles, PartyPopper } from 'lucide-react'
import { nexiManifest, type NexiManifest, type NexiState } from '@/shared/assets/nexi/nexi-assets'

export type { NexiState }
const icons = { bienvenida: Hand, conversación: MessageCircle, análisis: Search, descubrimiento: Sparkles, celebración: PartyPopper, acompañamiento: HeartHandshake }

/** Prioridad: visual personalizado > imagen del manifiesto > icono Lucide (también ante error de carga). */
export function NexiAvatar({ state, visual, manifest = nexiManifest }: { state: NexiState; visual?: ReactNode; manifest?: NexiManifest }) {
  const reduce = useReducedMotion()
  const [failedSrc, setFailedSrc] = useState<string>()
  const Icon = icons[state]
  const src = manifest[state].src
  const showImage = !visual && src && src !== failedSrc
  return (
    <figure className="flex flex-col items-center gap-3">
      <motion.div key={state} initial={reduce ? false : { opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }} transition={{ duration: reduce ? 0 : 0.25 }}
        aria-hidden="true" className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-accent text-brand-accent-foreground">
        {visual ?? (showImage
          ? <img src={src} alt="" width={80} height={80} loading="lazy" decoding="async" className="size-full object-contain" onError={() => setFailedSrc(src)} />
          : <Icon className="size-9" />)}
      </motion.div>
      <figcaption className="text-center text-sm"><span className="font-semibold">NEXI · {state}</span><span className="block text-xs text-muted">Identidad provisional</span></figcaption>
    </figure>
  )
}
