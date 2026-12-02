import { useState } from 'react'
import { FlaskConical } from 'lucide-react'
import { navigate } from '@/shared/navigation/hash'
import { TIPOS_PREGUNTA, type MensajeVista, type RespuestaVista, type TipoPregunta } from '../model/vista'
import { TURNOS_FIXTURE } from '../fixtures/preguntas.fixture'
import { FixtureGateway } from '../fixtures/fixtureGateway'
import type { ErrorOrientacion } from '../gateway/OrientationGateway'
import OrientationPage from '../OrientationPage'
import { OrientationShell } from '../ui/OrientationShell'
import { resumenRespuesta } from '../ui/resumen'

type Modo = 'catalogo' | 'recorrido'
const FALLOS: Record<string, ErrorOrientacion> = {
  red: { tipo: 'red' },
  '404': { tipo: 'sesion_no_encontrada' },
  '422': { tipo: 'validacion', mensaje: 'Mensaje 422 de ejemplo (fixture).' },
  '429': { tipo: 'demasiadas_solicitudes' },
}

/**
 * SOLO DESARROLLO (#/dev/orientacion). Datos de ejemplo; no es un servicio de orientación.
 * - Catálogo: cada renderizador por separado.
 * - Recorrido simulado: el controlador real con FixtureGateway (orden fijo, sin motor vocacional).
 */
export default function DevOrientationPage() {
  const [modo, setModo] = useState<Modo>('catalogo')
  const [tipo, setTipo] = useState<TipoPregunta>('opcion_unica')
  const [enviada, setEnviada] = useState<RespuestaVista | null>(null)
  const [extra, setExtra] = useState<MensajeVista[]>([])
  const [gateway, setGateway] = useState(() => new FixtureGateway())
  const [aviso, setAviso] = useState('')
  const [version, setVersion] = useState(0)

  const cambiarModo = (nuevo: Modo) => { setModo(nuevo); setGateway(new FixtureGateway()); setVersion(v => v + 1); setEnviada(null); setExtra([]); setAviso('') }
  const turno = TURNOS_FIXTURE[tipo]

  const banner = (
    <div role="note" className="relative z-20 border-b border-warning bg-surface px-4 py-3 text-sm sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
        <FlaskConical aria-hidden="true" className="size-4 text-warning" />
        <strong>{modo === 'recorrido' ? 'Recorrido simulado (fixtures).' : 'Datos de ejemplo (fixtures).'}</strong>
        <span>Vista de desarrollo; no es un servicio real de orientación.</span>
        <label className="flex items-center gap-2">Vista
          <select value={modo} onChange={e => cambiarModo(e.target.value as Modo)} className="min-h-11 rounded-md border border-border-strong bg-surface px-2">
            <option value="catalogo">Catálogo por tipo</option>
            <option value="recorrido">Recorrido simulado</option>
          </select>
        </label>
        {modo === 'catalogo' ? (
          <label className="flex items-center gap-2">Tipo de pregunta
            <select value={tipo} onChange={e => { setTipo(e.target.value as TipoPregunta); setEnviada(null); setExtra([]) }}
              className="min-h-11 rounded-md border border-border-strong bg-surface px-2">
              {TIPOS_PREGUNTA.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
        ) : (
          <label className="flex items-center gap-2">Simular en el próximo envío
            <select value="" onChange={e => { const f = FALLOS[e.target.value]; if (f) { gateway.programarFallo(f); setAviso(`Error ${e.target.value} programado.`) } }}
              className="min-h-11 rounded-md border border-border-strong bg-surface px-2">
              <option value="">Elegir…</option>
              {Object.keys(FALLOS).map(k => <option key={k} value={k}>{k}</option>)}
            </select>
            <span role="status" className="text-xs text-muted">{aviso}</span>
          </label>
        )}
      </div>
      {modo === 'catalogo' && enviada && <pre aria-label="Respuesta producida" className="mx-auto mt-2 max-w-6xl overflow-x-auto rounded bg-background p-2 text-xs">{JSON.stringify(enviada)}</pre>}
    </div>
  )

  if (modo === 'recorrido') {
    return <OrientationPage key={version} gateway={gateway} modo="solo" banner={banner} onSalir={() => navigate('#inicio')} />
  }
  return (
    <OrientationShell turno={turno} banner={banner}
      mensajes={[{ id: `nexi-${tipo}`, emisor: 'nexi', texto: turno.mensajeNexi }, ...extra]}
      onAnswer={r => { setEnviada(r); if (turno.pregunta) setExtra([{ id: `user-${tipo}`, emisor: 'user', texto: resumenRespuesta(turno.pregunta, r) }]) }} />
  )
}
