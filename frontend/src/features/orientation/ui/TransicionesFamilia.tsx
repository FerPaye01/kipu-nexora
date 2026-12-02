import { Button } from '@heroui/react'
import { motion, useReducedMotion } from 'motion/react'
import { RotateCcw, UsersRound } from 'lucide-react'
import { NexiAvatar } from '@/shared/ui/NexiAvatar'

/** Transición visual estudiante → familia: aparece mientras el backend pide dilemas a la familia. */
export function TransicionFamilia() {
  const reduce = useReducedMotion()
  return (
    <motion.section aria-labelledby="turno-familia" initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.3 }} className="hero-gradient flex flex-col gap-4 rounded-xl border border-border p-5 text-foreground sm:flex-row sm:items-center sm:p-6">
      <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded-full bg-surface text-primary"><UsersRound className="size-7" /></span>
      <div className="space-y-1">
        <p className="text-sm font-semibold uppercase tracking-wider text-primary">Turno de la familia</p>
        <h2 id="turno-familia" className="text-xl font-bold">Ahora responde un familiar</h2>
        <p className="leading-relaxed">Pasa el dispositivo a tu mamá, papá o a quien te acompañe. Sus respuestas se comparan con las tuyas para conversar, no para decidir por ti.</p>
      </div>
    </motion.section>
  )
}

/** Cierre de la experiencia: turno final del backend sin pregunta pendiente. */
export function CierreExperiencia({ onReiniciar }: { onReiniciar: () => void }) {
  const reduce = useReducedMotion()
  return (
    <motion.section aria-labelledby="cierre-titulo" initial={reduce ? false : { opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: reduce ? 0 : 0.3 }} className="flex flex-col items-center gap-4 rounded-xl border border-border bg-surface p-6 text-center text-foreground">
      <NexiAvatar state="celebración" size="lg" caption={false} />
      <h2 id="cierre-titulo" tabIndex={-1} className="text-2xl font-bold">¡Terminaste tu orientación!</h2>
      <p className="max-w-xl leading-relaxed text-muted">Tus opciones, tu perfil y el resumen para tu familia quedan abajo para revisarlos con calma. Recuerda: estas opciones orientan, no deciden por ti.</p>
      <Button variant="outline" className="rounded-full" onPress={onReiniciar}><RotateCcw aria-hidden="true" /> Empezar una nueva orientación</Button>
    </motion.section>
  )
}
