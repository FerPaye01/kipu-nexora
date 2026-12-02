import { lazy, Suspense, useId, useMemo, useState } from 'react'
import { Button } from '@heroui/react'
import { Gamepad2, Info, X } from 'lucide-react'
import { OptionCard } from '@/shared/ui/OptionCard'
import type { ChallengesAdapter } from '@/features/juegos/adaptador'
import { RETOS } from '@/features/juegos/catalogo'
import { codigosDeclarados, codigosParaPregunta } from '@/features/juegos/s3Reto'
import type { ResultadoReto } from '@/features/juegos/tipos'
import type { PreguntaVista, RespuestaVista } from '../model/vista'
import { QuestionFrame } from './QuestionFrame'
import { respuesta, seleccionValida } from './validacion'

const ChallengesHub = lazy(() => import('@/features/juegos/ChallengesHub').then(m => ({ default: m.ChallengesHub })))

export const TEXTO_TRANSPARENCIA = 'Estas experiencias nos ayudan a conocer qué actividades disfrutas. No son exámenes ni determinan tus capacidades.'

type Props = { pregunta: PreguntaVista; onAnswer: (respuesta: RespuestaVista) => void; disabled?: boolean }

/**
 * `S3_reto`: etapa de retos dentro de la orientación. Reutiliza los retos y su reflexión cerrada (ChallengesHub);
 * solo lo declarado en las reflexiones se traduce a códigos ofrecidos por el backend, que el estudiante revisa antes
 * de enviar una única respuesta por el controlador existente. «Saltar» envía `codigos: []`.
 */
export default function RetosPregunta({ pregunta, onAnswer, disabled = false }: Props) {
  const [abierto, setAbierto] = useState(false)
  const [resultados, setResultados] = useState<ResultadoReto[]>([])
  const [descartados, setDescartados] = useState<string[]>([])
  const panelId = useId()
  // Solo los retos cuyo código ofrece el backend en esta pregunta.
  const catalogo = useMemo(() => RETOS.filter(r => pregunta.opciones.some(o => o.codigo === r.id)), [pregunta.opciones])
  // El hub registra cada resultado una vez; se deduplica por identidad (doble efecto en desarrollo).
  const adapter = useMemo<ChallengesAdapter>(() => ({
    registrar: r => { setResultados(prev => prev.includes(r) ? prev : [...prev, r]); return Promise.resolve() },
  }), [])

  const derivados = codigosParaPregunta(pregunta, codigosDeclarados(resultados))
  const elegidos = derivados.filter(c => !descartados.includes(c))
  const etiqueta = (c: string) => pregunta.opciones.find(o => o.codigo === c)?.etiqueta ?? c
  const alternar = (c: string, marcado: boolean) => setDescartados(prev => marcado ? prev.filter(x => x !== c) : [...prev, c])
  const pista = elegidos.length > pregunta.maxSelecciones ? `Elige hasta ${pregunta.maxSelecciones}.`
    : 'Prueba al menos un reto y cuéntanos qué disfrutaste, o salta esta etapa.'

  return (
    <QuestionFrame pregunta={pregunta} onAnswer={onAnswer} disabled={disabled} pista={pista}
      construir={() => elegidos.length > 0 && seleccionValida(pregunta, elegidos) ? respuesta(pregunta, { codigos: elegidos }) : null}>
      <p className="flex gap-2 rounded-lg border border-border bg-background p-3 text-sm">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" /> {TEXTO_TRANSPARENCIA}
      </p>
      <div className="rounded-xl border border-border bg-surface">
        {abierto ? (
          <div id={panelId} className="space-y-4 p-4 sm:p-6">
            <Button variant="outline" size="sm" className="rounded-full" onPress={() => setAbierto(false)} aria-controls={panelId}>
              <X aria-hidden="true" /> Cerrar retos
            </Button>
            <Suspense fallback={<p role="status" className="text-muted">Cargando retos…</p>}>
              <ChallengesHub catalogo={catalogo} adapter={adapter}
                intro="Juega uno o varios. Al terminar cada uno, la reflexión es opcional: solo lo que marques ahí se puede compartir." />
            </Suspense>
          </div>
        ) : (
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <p className="text-sm">{resultados.length ? `Retos probados: ${resultados.length}. Puedes probar otro.` : `Te proponemos ${catalogo.length} miniretos de pocos minutos.`}</p>
            <Button className="rounded-full" isDisabled={disabled || catalogo.length === 0} onPress={() => setAbierto(true)} aria-expanded={false} aria-controls={panelId}>
              <Gamepad2 aria-hidden="true" /> {resultados.length ? 'Ver retos' : 'Empezar un reto'}
            </Button>
          </div>
        )}
      </div>
      <fieldset aria-describedby={`${panelId}-resumen`}>
        <legend className="font-semibold">Lo que compartiremos</legend>
        <p id={`${panelId}-resumen`} aria-live="polite" className="mt-1 text-sm text-muted">
          {derivados.length ? 'Viene de tus reflexiones. Desmarca lo que no quieras compartir.'
            : resultados.length ? 'Tus reflexiones no marcaron preferencias. Puedes probar otro reto o saltar esta etapa.'
              : 'Aún nada: aparecerá lo que marques en la reflexión de cada reto.'}
        </p>
        {derivados.length > 0 && <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {derivados.map(c => <OptionCard key={c} value={c} label={etiqueta(c)} checked={elegidos.includes(c)} disabled={disabled}
            onChange={marcado => alternar(c, marcado)} />)}
        </div>}
      </fieldset>
    </QuestionFrame>
  )
}
