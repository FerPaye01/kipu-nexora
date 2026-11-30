import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'

type Props = { sender: 'nexi' | 'user' | 'system'; children: ReactNode }
const labels = { nexi: 'NEXI', user: 'Tú', system: 'Sistema' }
export function ConversationBubble({ sender, children }: Props) {
  const reduce = useReducedMotion()
  const color = sender === 'user' ? 'ml-auto bg-primary text-primary-foreground' : sender === 'nexi' ? 'bg-secondary text-secondary-foreground' : 'mx-auto border border-border bg-surface text-foreground'
  return (
    <motion.article initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.25 }} aria-label={labels[sender]}
      className={'max-w-[90%] rounded-lg p-4 break-words sm:max-w-[80%] ' + color}>
      <p className="mb-2 text-sm font-semibold">{labels[sender]}</p>
      <div className="leading-relaxed">{children}</div>
    </motion.article>
  )
}
