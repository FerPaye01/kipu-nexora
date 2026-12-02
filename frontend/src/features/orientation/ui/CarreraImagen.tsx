import { useState } from 'react'
import {
  BriefcaseBusiness, ConciergeBell, Cpu, Factory, GraduationCap, HardHat, HeartPulse, Palette, Users, type LucideIcon,
} from 'lucide-react'
import { resolverImagenCarrera, type ImagenCarrera } from '@/shared/assets/carreras/carrera-assets'

/** Fallback por área (las 8 áreas del CSV oficial). Un área no prevista usa el fallback genérico. */
const AREAS: Record<string, { icono: LucideIcon; tono: string }> = {
  'Tecnología': { icono: Cpu, tono: 'from-secondary via-surface to-secondary' },
  'Ingeniería': { icono: HardHat, tono: 'from-brand-accent via-surface to-secondary' },
  'Salud': { icono: HeartPulse, tono: 'from-secondary via-surface to-brand-accent' },
  'Negocios': { icono: BriefcaseBusiness, tono: 'from-brand-accent via-surface to-brand-accent' },
  'Sociales y comunicación': { icono: Users, tono: 'from-secondary via-surface to-brand-accent' },
  'Arte y diseño': { icono: Palette, tono: 'from-brand-accent via-surface to-secondary' },
  'Industria': { icono: Factory, tono: 'from-secondary via-surface to-secondary' },
  'Servicios': { icono: ConciergeBell, tono: 'from-brand-accent via-surface to-brand-accent' },
}
const GENERICO = { icono: GraduationCap, tono: 'from-secondary via-surface to-brand-accent' }

type Props = {
  careerId: string
  /** Inyectable para pruebas y para el laboratorio; por defecto, el manifiesto real. */
  resolver?: (careerId: string) => ImagenCarrera
  className?: string
}

/**
 * Cabecera visual 16:9 de una carrera, decorativa (el nombre siempre está en el texto de la tarjeta).
 * disponible → imagen diferida con object-cover; pendiente → fallback por área; desconocida o error → genérico.
 * Quien la usa debe pasar `key={careerId}` para reiniciar el estado de error al cambiar de carrera.
 */
export function CarreraImagen({ careerId, resolver = resolverImagenCarrera, className = '' }: Props) {
  const imagen = resolver(careerId)
  const [fallo, setFallo] = useState(false)
  const estado = fallo ? 'error' : imagen.estado
  const fallback = imagen.estado === 'pendiente' && !fallo ? AREAS[imagen.area] ?? GENERICO : GENERICO
  const Icono = fallback.icono
  return (
    <div aria-hidden="true" data-imagen-estado={estado} data-area={imagen.estado !== 'desconocida' ? imagen.area : undefined}
      className={'relative aspect-video w-full overflow-hidden bg-secondary ' + className}>
      {imagen.estado === 'disponible' && !fallo
        ? <img src={imagen.src} alt="" width={640} height={360} loading="lazy" decoding="async"
            className="absolute inset-0 size-full object-cover" onError={() => setFallo(true)} />
        : (
          <div className={'absolute inset-0 flex items-center justify-center bg-gradient-to-br ' + fallback.tono}>
            <div className="absolute -right-8 -top-8 size-32 rounded-full border-[10px] border-primary/10" />
            <div className="absolute -bottom-10 -left-6 size-36 rounded-full border-[10px] border-primary/10" />
            <Icono className="relative size-14 text-primary" strokeWidth={1.5} />
          </div>
        )}
    </div>
  )
}
