import { useId } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Check } from 'lucide-react'

type Props = {
  label: string; description?: string; checked: boolean; onChange: (checked: boolean) => void
  disabled?: boolean; type?: 'checkbox' | 'radio'; name?: string; value: string
  /** Etiqueta breve junto al nombre (p. ej. «Nueva»). */
  badge?: string
}
export function OptionCard({ label, description, checked, onChange, disabled = false, type = 'checkbox', name, value, badge }: Props) {
  const id = useId()
  const reduce = useReducedMotion()
  return (
    <motion.div animate={{ scale: checked && !reduce ? 1.015 : 1 }} transition={{ duration: reduce ? 0 : 0.15 }} className="min-w-0">
      <label className={'option-card relative flex min-h-20 cursor-pointer items-start gap-3 rounded-lg border p-4 ' +
        (disabled ? 'cursor-not-allowed border-dashed border-border-strong bg-background text-muted'
          : checked ? 'border-primary bg-secondary text-secondary-foreground' : 'border-border-strong bg-surface text-foreground')}>
        <input className="mt-1 size-5 shrink-0 accent-primary" type={type} name={name} value={value}
          checked={checked} disabled={disabled} onChange={event => onChange(event.target.checked)}
          aria-describedby={description ? id : undefined} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{label}{badge && <span className="ml-2 inline-block rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 align-middle text-xs font-semibold text-primary">{badge}</span>}</span>
          {description && <span id={id} className="mt-1 block text-sm">{description}</span>}
        </span>
        {checked && <Check aria-hidden="true" className="size-5 shrink-0" />}
      </label>
    </motion.div>
  )
}
