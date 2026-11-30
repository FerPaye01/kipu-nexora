import { useState } from 'react'
import { ComponentCatalog } from '@/shared/catalog/ComponentCatalog'
import { Button } from '@heroui/react'
import { ArrowRight, Check, Sparkles } from 'lucide-react'
import { ThemeSelector } from '@/shared/ui/ThemeSelector'

const colors = [
  ['Primary', 'primary'], ['Secondary', 'secondary'], ['Accent', 'brand-accent'],
  ['Background', 'background'], ['Surface', 'surface'], ['Foreground', 'foreground'],
  ['Muted', 'muted'], ['Border', 'border'], ['Success', 'success'],
  ['Warning', 'warning'], ['Danger', 'danger'], ['Info', 'info'],
] as const

export default function CatalogPage() {
  const [message, setMessage] = useState('Los botones son muestras locales; no envían datos.')
  return (
    <div className="min-h-svh bg-background text-foreground">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:p-4">Saltar al contenido</a>
      <header className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-6 pt-10 sm:flex-row sm:items-start sm:px-10">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold tracking-wide text-primary"><Sparkles aria-hidden="true" size={18} /> NEXORA AI · KIPU LABS</p>
          <p className="mt-3 text-sm text-muted">Catálogo de desarrollo · <a className="underline" href="#inicio">Volver a la Landing</a></p>
        </div>
        <ThemeSelector />
      </header>
      <main id="contenido" tabIndex={-1} className="catalog-enter mx-auto max-w-6xl space-y-10 px-6 pb-16 sm:px-10">
        <section aria-labelledby="title" className="max-w-3xl">
          <p className="mb-4 text-sm font-semibold text-primary">HUMAN-CENTERED PREMIUM</p>
          <h1 id="title" className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">Una base cercana.<br />Espacio para explorar.</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">Catálogo temporal del Design System. Calidez, claridad y una personalidad joven, con espacio para lo que importa.</p>
          <p className="mt-4 text-sm">NEXI será un personaje ilustrado. Sus assets definitivos están pendientes.</p>
        </section>
        <section aria-labelledby="colors">
          <h2 id="colors" className="mb-5 text-2xl font-bold">01 / Color con intención</h2>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {colors.map(([label, token]) => (
              <li key={token} className="overflow-hidden rounded-lg border border-border bg-surface">
                <div aria-hidden="true" className="h-20" style={{ backgroundColor: 'var(--nx-' + token + ')' }} />
                <p className="p-3 text-sm font-semibold">{label}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">Los colores de estado siempre se acompañan de texto. Los bordes suaves son decorativos.</p>
        </section>
        <section aria-labelledby="type" className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-border bg-surface p-6 shadow-soft sm:p-8">
            <h2 id="type" className="text-2xl font-bold">02 / Una voz humana</h2>
            <p className="mt-6 font-display text-3xl font-semibold">Tu camino empieza contigo.</p>
            <p className="mt-3 text-sm text-muted">Plus Jakarta Sans · títulos · 600–700</p>
            <p className="mt-6 leading-relaxed">Inter aporta claridad al contenido. Explora con calma, compara lo que importa y conversa en familia. Orientamos, nunca decidimos.</p>
            <p className="mt-3 text-sm text-muted">Inter · contenido · 400–600 · á é í ó ú ü ñ ¿¡</p>
          </div>
          <div className="rounded-xl bg-brand-accent p-6 text-brand-accent-foreground sm:p-8">
            <h2 className="text-2xl font-bold">Calidez sin ruido</h2>
            <p className="mt-4 leading-relaxed">El acento durazno acompaña momentos humanos. El violeta identifica las acciones principales.</p>
            <p className="mt-6 text-sm">Espaciado: base 4 px<br />Radios: 8 / 12 / 16 / 24 px<br />Movimiento: 150 / 250 / 400 ms</p>
          </div>
        </section>
        <section aria-labelledby="buttons" className="rounded-xl border border-border bg-surface p-6 shadow-soft sm:p-8">
          <h2 id="buttons" className="mb-6 text-2xl font-bold">03 / Acciones claras</h2>
          <div className="flex flex-wrap gap-4">
            <Button onPress={() => setMessage('Acción principal comprobada.')}><ArrowRight aria-hidden="true" /> Principal</Button>
            <Button variant="secondary" onPress={() => setMessage('Acción secundaria comprobada.')}>Secundario</Button>
            <Button variant="outline" onPress={() => setMessage('Botón de contorno comprobado.')}>Contorno</Button>
            <Button variant="danger" onPress={() => setMessage('Muestra de peligro comprobada; no se ha eliminado nada.')}>Peligro</Button>
            <Button isDisabled>No disponible</Button>
          </div>
          <p role="status" className="mt-5 min-h-12 text-sm text-muted">{message}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <p className="rounded-md bg-success p-4 text-success-foreground"><Check aria-hidden="true" className="mr-2 inline size-4" /> Éxito · muestra de estado</p>
            <p className="rounded-md bg-warning p-4 text-warning-foreground">Aviso · revisa la información</p>
            <p className="rounded-md bg-danger p-4 text-danger-foreground">Error · muestra sin acción real</p>
            <p className="rounded-md bg-info p-4 text-info-foreground">Información · puedes explorar a tu ritmo</p>
          </div>
        </section>
        <ComponentCatalog />
        <footer className="border-t border-border pt-6 text-sm text-muted">Catálogo de desarrollo. Sin orientación vocacional ni conexión al backend.</footer>
      </main>
    </div>
  )
}
