import { lazy } from 'react'
import { notasParaGrafico } from '../model/graficos'
import type { PerfilVista } from '../model/perfil'
import { ChartFrame } from './ChartFrame'

const NotasChart = lazy(() => import('./charts/NotasChart'))

/** V1 · Notas que declaraste: gráfico ordinal C → AD y tabla equivalente con letras. */
export function SeccionNotas({ notas }: { notas: PerfilVista['notas'] }) {
  const { puntos, noCompartidas } = notasParaGrafico(notas)
  const resumen = puntos.map(p => `${p.curso}: ${p.letra}`).join('; ')
  const tabla = (
    <table className="w-full text-left text-sm">
      <caption className="sr-only">Notas que declaraste por curso</caption>
      <thead><tr className="text-muted"><th scope="col" className="py-2">Curso</th><th scope="col">Nota declarada</th></tr></thead>
      <tbody>
        {puntos.map(p => <tr key={p.curso} className="border-t border-border"><th scope="row" className="py-2 font-medium">{p.curso}</th><td className="font-semibold">{p.letra}</td></tr>)}
        {noCompartidas.map(c => <tr key={c} className="border-t border-border"><th scope="row" className="py-2 font-medium">{c}</th><td className="text-muted">No compartida</td></tr>)}
      </tbody>
    </table>
  )
  return (
    <ChartFrame titulo="Notas que declaraste" tabla={tabla}
      descripcion={<>Escala de letras de C a AD. Son las notas que compartiste: no las convertimos en puntajes ni promedios.{resumen && <span className="sr-only"> {resumen}.</span>}</>}
      grafico={puntos.length ? <NotasChart puntos={puntos} /> : <p className="text-sm text-muted">Todavía no compartiste tus notas.</p>}
      pie={noCompartidas.length > 0 && puntos.length > 0 ? <p className="text-sm text-muted">No compartidas: {noCompartidas.join(', ')}.</p> : null} />
  )
}
