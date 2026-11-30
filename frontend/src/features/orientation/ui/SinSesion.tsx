import { Button } from '@heroui/react'
import { RotateCcw } from 'lucide-react'

/** Recarga o enlace directo sin sesión en memoria: no se finge una recuperación (orientation.md §6). */
export function SinSesion({ onEmpezar }: { onEmpezar: () => void }) {
  return (
    <main className="hero-gradient flex min-h-svh items-center justify-center px-4 text-foreground">
      <div className="max-w-md rounded-xl border border-border bg-surface/90 p-8 text-center shadow-soft">
        <h1 className="text-2xl font-bold">No hay una sesión activa</h1>
        <p className="mt-3 text-muted">La sesión de orientación no se puede recuperar en esta versión. Puedes empezar de nuevo cuando quieras.</p>
        <Button className="mt-6 rounded-full" onPress={onEmpezar}><RotateCcw aria-hidden="true" /> Empezar de nuevo</Button>
      </div>
    </main>
  )
}
