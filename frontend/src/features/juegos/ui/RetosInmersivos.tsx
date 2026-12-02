import { lazy, Suspense, type ReactNode } from 'react'
import { Button, Modal } from '@heroui/react'
import { ArrowLeft, Gamepad2 } from 'lucide-react'
import type { ChallengesAdapter } from '../adaptador'
import type { RetoMeta } from '../tipos'

// El contenedor y cada reto se descargan solo al abrir la experiencia.
const ChallengesHub = lazy(() => import('../ChallengesHub').then(m => ({ default: m.ChallengesHub })))

type Props = {
  abierto: boolean
  onCerrar: () => void
  /** Texto del botón que vuelve a la pantalla de origen (orientación o recomendaciones). */
  volverLabel: string
  intro?: ReactNode
  catalogo?: readonly RetoMeta[]
  adapter?: ChallengesAdapter
}

/**
 * NEXI Challenges a pantalla completa (diálogo HeroUI/React Aria, sin ruta propia ni API Fullscreen).
 * React Aria gestiona foco contenido, Escape, bloqueo del scroll de fondo y retorno del foco al disparador.
 * Cerrar no envía respuestas ni avanza la orientación: solo desmonta el contenedor de retos.
 */
export function RetosInmersivos({ abierto, onCerrar, volverLabel, intro, catalogo, adapter }: Props) {
  return (
    <Modal.Backdrop isOpen={abierto} onOpenChange={o => { if (!o) onCerrar() }}>
      <Modal.Container size="full" scroll="inside">
        <Modal.Dialog className="bg-background p-0 text-foreground">
          <Modal.Header className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3 sm:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-primary"><Gamepad2 className="size-5" /></span>
              <div className="min-w-0">
                <Modal.Heading className="font-display text-xl font-bold sm:text-2xl">NEXI Challenges</Modal.Heading>
                <p className="text-sm text-muted">Miniretos para explorar qué actividades disfrutas.</p>
              </div>
            </div>
            <Button slot="close" variant="outline" className="min-h-11 rounded-full"><ArrowLeft aria-hidden="true" /> {volverLabel}</Button>
          </Modal.Header>
          <Modal.Body className="px-4 py-6 text-foreground sm:px-8 sm:py-8">
            <div className="mx-auto w-full max-w-6xl">
              <Suspense fallback={<p role="status" className="text-muted">Cargando retos…</p>}>
                <ChallengesHub catalogo={catalogo} adapter={adapter} intro={intro} />
              </Suspense>
            </div>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}
