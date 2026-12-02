import type { RetoMeta } from '../tipos'

/** Espacio para la futura ilustración original del reto; mientras no exista, icono sobre degradado (decorativo). */
export function RetoArte({ reto, grande = false }: { reto: RetoMeta; grande?: boolean }) {
  const Icono = reto.icono
  return (
    <div aria-hidden="true" data-testid={`arte-${reto.id}`}
      className={'relative flex items-center justify-center overflow-hidden rounded-lg ' + reto.tono + (grande ? ' aspect-[16/9]' : ' aspect-[4/3]')}>
      {reto.ilustracion
        ? <img src={reto.ilustracion} alt="" className="size-full object-contain" loading="lazy" decoding="async" />
        : <>
          <div className="absolute -right-6 -top-6 size-24 rounded-full border-8 border-primary/10" />
          <div className="absolute -bottom-8 -left-4 size-28 rounded-full border-8 border-primary/10" />
          <Icono className={(grande ? 'size-20' : 'size-14') + ' relative text-primary'} strokeWidth={1.5} />
        </>}
    </div>
  )
}
