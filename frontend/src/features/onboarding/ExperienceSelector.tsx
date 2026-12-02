import { Users } from 'lucide-react'
import { OptionCard } from '@/shared/ui/OptionCard'
import type { Modo } from './routes'
import { EXPERIENCIAS } from './experiencias'

/** Solo se muestran los modos disponibles; los familiares siguen en el contrato interno (`EXPERIENCIAS`). */
export function ExperienceSelector({ value, onChange, hintId }: { value: Modo | null; onChange: (modo: Modo) => void; hintId: string }) {
  return (
    <fieldset aria-describedby={value ? undefined : hintId}>
      <legend className="mb-4 font-semibold">¿Cómo quieres usar NEXORA hoy?</legend>
      <div className="grid gap-3">
        {EXPERIENCIAS.filter(e => e.disponible).map(({ modo, etiqueta, descripcion }) => (
          <OptionCard key={modo} type="radio" name="modo" value={modo} label={etiqueta} description={descripcion}
            checked={value === modo} onChange={checked => { if (checked) onChange(modo) }} />
        ))}
      </div>
      <p className="mt-4 flex gap-2 text-sm text-muted">
        <Users aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
        Tu familia puede acompañarte después: al final de la orientación tendrás un resumen para conversarlo juntos.
      </p>
    </fieldset>
  )
}
