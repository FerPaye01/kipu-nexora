import { OptionCard } from '@/shared/ui/OptionCard'
import type { Modo } from './routes'
import { EXPERIENCIAS } from './experiencias'

export function ExperienceSelector({ value, onChange, hintId }: { value: Modo | null; onChange: (modo: Modo) => void; hintId: string }) {
  return (
    <fieldset aria-describedby={value ? undefined : hintId}>
      <legend className="mb-4 font-semibold">¿Cómo quieres usar NEXORA hoy?</legend>
      <div className="grid gap-3">
        {EXPERIENCIAS.map(({ modo, etiqueta, descripcion, disponible }) => (
          <OptionCard key={modo} type="radio" name="modo" value={modo} label={etiqueta} description={descripcion}
            checked={value === modo} disabled={!disponible} onChange={checked => { if (checked) onChange(modo) }} />
        ))}
      </div>
    </fieldset>
  )
}
