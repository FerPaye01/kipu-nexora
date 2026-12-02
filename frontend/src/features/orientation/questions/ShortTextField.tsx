import { useId } from 'react'
import { ShieldAlert } from 'lucide-react'
import { MAX_MENSAJE } from './validacion'

/** Campo de texto libre: aviso Zero-PII fijo, contador y límite del contrato (500). No se guarda. */
export function ShortTextField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const id = useId()
  const avisoId = useId()
  const contadorId = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">{label}</label>
      <textarea id={id} value={value} maxLength={MAX_MENSAJE} rows={3} onChange={event => onChange(event.target.value)}
        aria-describedby={`${avisoId} ${contadorId}`}
        className="w-full rounded-md border border-border-strong bg-surface p-3 text-foreground" />
      <div className="mt-1 flex flex-wrap justify-between gap-2 text-xs text-muted">
        <p id={avisoId} className="flex items-center gap-1"><ShieldAlert aria-hidden="true" className="size-4" /> No escribas nombres, DNI, teléfono, correo ni colegio. No se guarda.</p>
        <p id={contadorId}>{value.length}/{MAX_MENSAJE}</p>
      </div>
    </div>
  )
}
