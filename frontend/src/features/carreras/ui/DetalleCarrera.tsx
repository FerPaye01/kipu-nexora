import { Button, Modal } from '@heroui/react'
import { ArrowUpRight, Sparkles } from 'lucide-react'
import { dato, type RecomendacionVista } from '@/features/orientation/model/recomendacion'
import { CarreraImagen } from '@/features/orientation/ui/CarreraImagen'
import { duracion, pensionReferencial, procedencia } from '../model/presentacion'
import { AVISO_ECONOMICO, DatoCarrera, ListaDatos, Viabilidad } from './DatosCarrera'

export type DetalleCarreraProps = { carrera: RecomendacionVista; disabled?: boolean }

/** HeroUI/React Aria gestiona diálogo, foco contenido, Escape y retorno al botón disparador. */
export function DetalleCarrera({ carrera: r, disabled = false }: DetalleCarreraProps) {
  return <Modal>
    <Button variant="outline" className="min-h-11" isDisabled={disabled} aria-label={`Ver detalle de ${dato(r.nombre)}`}>
      Explorar carrera<ArrowUpRight aria-hidden="true" className="size-4" />
    </Button>
    <Modal.Backdrop>
      <Modal.Container size="lg" scroll="inside">
        <Modal.Dialog className="bg-surface text-foreground">
          <Modal.CloseTrigger aria-label="Cerrar detalle" className="min-h-11 min-w-11" />
          <Modal.Header className="pr-12">
            <p className="text-sm text-muted">Un camino por explorar</p>
            <Modal.Heading className="font-display text-2xl font-bold">{dato(r.nombre)}</Modal.Heading>
          </Modal.Header>
          <Modal.Body className="space-y-6 break-words">
            <CarreraImagen careerId={r.id} className="max-h-48 w-full rounded-lg object-cover" />
            <section className="rounded-lg bg-secondary p-5 text-secondary-foreground">
              <h3 className="mb-3 flex items-center gap-2 font-semibold"><Sparkles aria-hidden="true" className="size-5 shrink-0" />Por qué aparece entre tus opciones</h3>
              <p className="leading-relaxed">{dato(r.razon)}</p>
            </section>
            <dl className="grid gap-6 sm:grid-cols-2">
              <DatoCarrera titulo="Tipo de formación">{dato(r.tipo)}</DatoCarrera>
              <DatoCarrera titulo="Área profesional">{dato(r.area)}</DatoCarrera>
              <DatoCarrera titulo="Duración">{duracion(r)}</DatoCarrera>
              <DatoCarrera titulo="Pensión mensual referencial">{pensionReferencial(r)}</DatoCarrera>
              <DatoCarrera titulo="Afinidades detectadas"><ListaDatos items={r.afinidades} /></DatoCarrera>
              <DatoCarrera titulo="Viabilidad económica"><Viabilidad carrera={r} /></DatoCarrera>
              <DatoCarrera titulo="Requisitos">{dato(r.familia?.requisitos)}</DatoCarrera>
              <DatoCarrera titulo="Inversión estimada">{dato(r.familia?.inversion)}</DatoCarrera>
              <DatoCarrera titulo="Salidas laborales"><ListaDatos items={r.familia?.salidas} /></DatoCarrera>
              <DatoCarrera titulo="Alertas o consejos">{dato(r.familia?.consejo)}</DatoCarrera>
              <DatoCarrera titulo="Procedencia de los datos">{procedencia(r)}</DatoCarrera>
            </dl>
            <p className="border-t border-border pt-4 text-sm text-muted">{AVISO_ECONOMICO}</p>
          </Modal.Body>
          <Modal.Footer><Button slot="close" variant="secondary" className="min-h-11">Volver a mis opciones</Button></Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  </Modal>
}
