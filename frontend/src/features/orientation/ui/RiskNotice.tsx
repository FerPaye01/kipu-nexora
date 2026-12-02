import { useId } from 'react'
import { HeartHandshake } from 'lucide-react'
import type { AvisoVista } from '../model/resultados'
import { dato } from '../model/recomendacion'

/** Contenido recibido, sin diagnóstico, clasificación local ni teléfonos/enlaces añadidos. */
export function RiskNotice({ aviso }: { aviso: AvisoVista }) {
  const id = useId()
  return <section aria-labelledby={id} className="space-y-4 rounded-xl border border-border-strong bg-surface p-5 text-foreground sm:p-8">
    <h2 id={id} tabIndex={-1} className="flex items-center gap-3 text-xl font-bold"><HeartHandshake aria-hidden="true" className="shrink-0 text-primary" />Podemos hacer una pausa</h2>
    <p role="status" className="text-sm text-muted">La orientación está en pausa.</p>
    <p className="whitespace-pre-wrap break-words leading-relaxed">{aviso.texto?.trim() || 'El texto del aviso no está disponible.'}</p>
    {aviso.lineas.length > 0 ? <ul className="space-y-3">{aviso.lineas.map((linea, index) => <li key={index} className="break-words rounded-lg border border-border p-4">
      <p className="font-semibold">{dato(linea.nombre)}</p><p>{dato(linea.descripcion)}</p>
    </li>)}</ul> : <p className="text-sm text-muted">Recursos de apoyo no disponibles en esta respuesta.</p>}
  </section>
}
