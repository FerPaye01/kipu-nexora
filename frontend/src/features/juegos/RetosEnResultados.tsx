import { useId, useState } from 'react'
import { Button } from '@heroui/react'
import { Gamepad2 } from 'lucide-react'
import { NexiAvatar } from '@/shared/ui/NexiAvatar'
import { RETOS } from './catalogo'
import { RetosInmersivos } from './ui/RetosInmersivos'

/**
 * NEXI Challenges bajo resultados VÁLIDOS (recommendations.md §10). Opcional y local:
 * se abre a pantalla completa (RetosInmersivos), sin desmontar recomendaciones, historial ni la pregunta pendiente,
 * y no envía turnos ni modifica la orientación. Al cerrar, el foco vuelve al botón que lo abrió.
 */
export default function RetosEnResultados({ disabled = false, repaso = false }: { disabled?: boolean; repaso?: boolean }) {
  const [abierto, setAbierto] = useState(false)
  const tituloId = useId()

  return (
    <section aria-labelledby={tituloId} className="overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-soft">
      <div className="hero-gradient flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-8">
        <NexiAvatar state="descubrimiento" size="lg" caption={false} />
        <div className="min-w-0 flex-1 space-y-3">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">Opcional</p>
          <h3 id={tituloId} className="text-2xl font-bold">{repaso ? 'NEXI Challenges · Vuelve a jugar' : 'NEXI Challenges · Prueba un minireto'}</h3>
          <p className="leading-relaxed">{repaso && 'Lo que compartiste en la etapa de retos ya se envió. '}Es solo para explorar: <strong>jugar no modifica tus recomendaciones</strong> ni mide tus capacidades.</p>
          <ul aria-label="Retos disponibles" className="flex flex-wrap gap-2">
            {RETOS.map(r => {
              const Icono = r.icono
              return <li key={r.id} className="inline-flex items-center gap-1.5 rounded-full bg-surface/80 px-3 py-1.5 text-sm font-medium">
                <Icono aria-hidden="true" className="size-4 text-primary" /> {r.titulo}
              </li>
            })}
          </ul>
          <Button size="lg" className="rounded-full font-semibold" isDisabled={disabled} onPress={() => setAbierto(true)} aria-haspopup="dialog">
            <Gamepad2 aria-hidden="true" /> Ver retos
          </Button>
        </div>
      </div>
      <RetosInmersivos abierto={abierto} onCerrar={() => setAbierto(false)} volverLabel="Volver a mis opciones" />
    </section>
  )
}
