import { useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Hand, HeartHandshake, MessageCircle, Search, Sparkles, PartyPopper } from 'lucide-react'
import { nexiManifest, type NexiManifest, type NexiState } from '@/shared/assets/nexi/nexi-assets'

export type { NexiState }
const icons = { bienvenida: Hand, conversación: MessageCircle, análisis: Search, descubrimiento: Sparkles, celebración: PartyPopper, acompañamiento: HeartHandshake }

/** Prioridad: visual personalizado > imagen del manifiesto > icono Lucide (también ante error de carga). */
type Props = { state: NexiState; visual?: ReactNode; manifest?: NexiManifest; size?: 'sm' | 'lg'; caption?: boolean }

/** `size="lg"`: ilustración sin caja (pasos del onboarding). `caption=false` cuando el texto cercano ya da el contexto. */
export function NexiAvatar({ state, visual, manifest = nexiManifest, size = 'sm', caption = true }: Props) {
  const reduce = useReducedMotion()
  const [failedSrc, setFailedSrc] = useState<string>()
  const Icon = icons[state]
  const src = manifest[state].src
  const showImage = !visual && src && src !== failedSrc
  const large = size === 'lg'
  const box = large
    ? 'flex size-40 shrink-0 items-center justify-center sm:size-48 lg:size-56'
    : 'flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-accent text-brand-accent-foreground'
  return (
    <figure className="flex flex-col items-center gap-3">
      <motion.div key={state} initial={reduce ? false : { opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }} transition={{ duration: reduce ? 0 : 0.25 }}
        aria-hidden="true" className={box}>
        {visual ?? (showImage
          ? <img src={src} alt="" width={large ? 224 : 80} height={large ? 224 : 80} loading="lazy" decoding="async" className={'size-full object-contain' + (large ? ' drop-shadow-xl' : '')} onError={() => setFailedSrc(src)} />
          : <span className={large ? 'flex size-full items-center justify-center rounded-full bg-gradient-to-br from-secondary to-brand-accent text-primary' : undefined}><Icon className={large ? 'size-16' : 'size-9'} /></span>)}
      </motion.div>
      {caption && <figcaption className="text-center text-sm"><span className="font-semibold">NEXI · {state}</span><span className="block text-xs text-muted">Identidad provisional</span></figcaption>}
    </figure>
  )
}
