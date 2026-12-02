import { Button, Spinner } from '@heroui/react'
import { Inbox, RefreshCw, TriangleAlert } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'

type Props =
  | { kind: 'loading' | 'empty'; title: string; description?: string }
  | { kind: 'error'; title: string; description?: string; onRetry: () => void; isRetrying?: boolean }

export function ContentState(props: Props) {
  const reduce = useReducedMotion()
  return (
    <motion.div initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }}
      transition={{ duration: reduce ? 0 : 0.25 }}
      className="rounded-lg border border-border bg-surface p-6 text-center">
      <div role={props.kind === 'error' ? 'alert' : 'status'}>
        {props.kind === 'loading' ? <span aria-hidden="true"><Spinner /></span> :
          props.kind === 'error' ? <TriangleAlert aria-hidden="true" className="mx-auto size-7 text-danger" /> :
            <Inbox aria-hidden="true" className="mx-auto size-7 text-muted" />}
        <p className="mt-3 font-semibold">{props.title}</p>
        {props.description && <p className="mt-2 text-sm text-muted">{props.description}</p>}
      </div>
      {props.kind === 'error' && <Button className="mt-4" variant="outline" onPress={props.onRetry} isDisabled={props.isRetrying}>
        <RefreshCw aria-hidden="true" />{props.isRetrying ? 'Reintentando…' : 'Reintentar'}
      </Button>}
    </motion.div>
  )
}
