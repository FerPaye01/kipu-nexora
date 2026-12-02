import { NexiAvatar } from '@/shared/ui/NexiAvatar'
export function RecommendationsHeader() {
  return <header className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
    <NexiAvatar state="descubrimiento" caption={false} />
    <div><p className="text-sm font-semibold text-primary">NEXI te acompaña</p><h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Caminos para explorar</h1><p className="mt-3 max-w-2xl text-muted">Revisa la información con calma. Estas opciones no deciden por ti.</p></div>
  </header>
}
