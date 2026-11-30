import { useEffect, useRef, type ReactNode } from 'react'
import { Button } from '@heroui/react'
import { LogOut } from 'lucide-react'
import type { RetoMeta } from '../tipos'

/** Marco compartido de un reto en juego: título enfocable y salida siempre disponible, sin confirmación. */
export function ChallengeFrame({ reto, onSalir, children }: { reto: RetoMeta; onSalir: () => void; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [])
  return (
    <section aria-labelledby="reto-en-juego" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="reto-en-juego" ref={heading} tabIndex={-1} className="text-2xl font-bold outline-none">{reto.titulo}</h2>
        <Button variant="outline" className="rounded-full" onPress={onSalir}><LogOut aria-hidden="true" /> Salir del reto</Button>
      </div>
      <div className="rounded-xl border border-border bg-surface p-4 sm:p-6">{children}</div>
    </section>
  )
}
