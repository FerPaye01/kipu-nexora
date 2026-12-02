import { useEffect, useMemo, useState } from 'react'
import { Button } from '@heroui/react'
import { PlugZap, RotateCcw, UserRound } from 'lucide-react'
import { crearClienteApi } from '@/shared/api/cliente'
import { configDesdeEntorno } from '@/shared/api/config'
import { ApiError } from '@/shared/api/errores'
import { ThemeSelector } from '@/shared/ui/ThemeSelector'
import { HttpGateway } from '../gateway/httpGateway'
import OrientationPage from '../OrientationPage'
import { RetomarForm } from '../ui/RetomarForm'

/** Solo desarrollo: si falta `VITE_API_BASE_URL`, se usa el backend local documentado y se indica en pantalla. */
const ORIGEN_LOCAL = 'http://127.0.0.1:8000'

type Sesion = { clave: number; gateway: HttpGateway; etiqueta: string } | null
type Conexion = { estado: 'comprobando' } | { estado: 'ok'; texto: string } | { estado: 'error'; texto: string }

const describir = (e: unknown) => e instanceof ApiError
  ? `${e.datos.tipo}${e.datos.status ? ` ${e.datos.status}` : ''}${e.datos.codigo ? ` (${e.datos.codigo})` : ''}: ${e.datos.mensaje}`
  : 'Error inesperado.'

/**
 * SOLO DESARROLLO (#/dev/orientacion-real): la experiencia de orientación existente con el gateway HTTP REAL.
 * Sin fixtures ni respuestas simuladas; si el backend falla, se muestra el error real.
 */
export default function DevOrientacionRealPage() {
  const config = configDesdeEntorno()
  const origen = config.ok ? config.origen : ORIGEN_LOCAL
  const api = useMemo(() => crearClienteApi({ origen }), [origen])
  const [conexion, setConexion] = useState<Conexion>({ estado: 'comprobando' })
  const [sesion, setSesion] = useState<Sesion>(null)
  const [errorDemo, setErrorDemo] = useState<string | null>(null)
  const [cargandoDemo, setCargandoDemo] = useState(false)

  const consultar = (signal?: AbortSignal) => {
    api.salud({ signal })
      .then(s => setConexion({ estado: 'ok', texto: `Contrato ${s.contrato} · ${s.carreras} carreras · banco ${s.banco} · proveedor ${s.proveedor_ia}` }))
      .catch((e: unknown) => { if (!(e instanceof ApiError && e.tipo === 'cancelada')) setConexion({ estado: 'error', texto: describir(e) }) })
  }
  const comprobar = () => { setConexion({ estado: 'comprobando' }); consultar() }
  useEffect(() => {
    const control = new AbortController()
    consultar(control.signal)
    return () => control.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al montar o cambiar de origen
  }, [api])
  useEffect(() => { const previo = document.title; document.title = 'Orientación real (desarrollo) · NEXORA AI'; return () => { document.title = previo } }, [])

  const nueva = () => setSesion(s => ({ clave: (s?.clave ?? 0) + 1, gateway: HttpGateway.desdeOrigen(origen), etiqueta: 'Sesión nueva (modo solo)' }))
  // 04.4.6.1: reanudación real con un código entregado por el backend; una sesión nueva limpia la anterior.
  const retomar = (codigo: string) => setSesion(s => ({ clave: (s?.clave ?? 0) + 1, gateway: HttpGateway.desdeOrigen(origen, { inicioRetomar: { codigo } }), etiqueta: 'Sesión retomada con código' }))
  const demoP01 = async () => {
    setErrorDemo(null); setCargandoDemo(true)
    try {
      const perfil = (await api.perfiles()).find(p => p.id === 'P01')
      if (!perfil) { setErrorDemo('El backend no devolvió el perfil P01.'); return }
      setSesion(s => ({ clave: (s?.clave ?? 0) + 1, gateway: HttpGateway.desdeOrigen(origen, { inicioDemo: { perfil } }), etiqueta: 'Perfil demo P01 (current_profile)' }))
    } catch (e) { setErrorDemo(describir(e)) } finally { setCargandoDemo(false) }
  }

  const banner = (
    <div role="note" className="relative z-20 border-b border-warning bg-surface px-4 py-3 text-sm sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
        <PlugZap aria-hidden="true" className="size-4 text-warning" />
        <strong>Laboratorio de integración real (solo desarrollo).</strong>
        <span>Backend: <code>{origen}</code>{config.ok ? '' : ' (VITE_API_BASE_URL no definida: valor local de desarrollo)'}</span>
        {sesion && <span className="text-muted">{sesion.etiqueta}</span>}
        {sesion && <Button size="sm" variant="outline" className="rounded-full" onPress={() => setSesion(null)}><RotateCcw aria-hidden="true" /> Volver al laboratorio</Button>}
      </div>
    </div>
  )

  if (sesion) return <OrientationPage key={sesion.clave} gateway={sesion.gateway} modo="solo" onSalir={() => setSesion(null)} banner={banner} />

  return (
    <main className="min-h-svh bg-background text-foreground">
      {banner}
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold">Orientación con backend real</h1>
          <ThemeSelector compact />
        </div>
        <p className="text-muted">Usa la experiencia de orientación existente contra FastAPI. No hay datos de ejemplo ni respaldo local: los errores son reales.</p>
        <section aria-labelledby="conexion-titulo" className="rounded-xl border border-border bg-surface p-5">
          <h2 id="conexion-titulo" className="font-semibold">Conexión</h2>
          <p role="status" className="mt-2 text-sm">
            {conexion.estado === 'comprobando' ? 'Comprobando GET /health…' : conexion.estado === 'ok' ? `Disponible. ${conexion.texto}` : `No disponible. ${conexion.texto}`}
          </p>
          <Button size="sm" variant="outline" className="mt-3 rounded-full" onPress={() => comprobar()}>Comprobar de nuevo</Button>
        </section>
        <div className="flex flex-wrap gap-3">
          <Button className="rounded-full" onPress={nueva}><PlugZap aria-hidden="true" /> Nueva sesión</Button>
          <Button variant="outline" className="rounded-full" onPress={() => { void demoP01() }} isDisabled={cargandoDemo}><UserRound aria-hidden="true" /> Perfil demo P01</Button>
        </div>
        {errorDemo && <p role="alert" className="rounded-lg border border-danger bg-surface p-3 text-sm">{errorDemo}</p>}
        <section aria-labelledby="retomar-titulo" className="space-y-3 rounded-xl border border-border bg-surface p-5">
          <h2 id="retomar-titulo" className="font-semibold">Retomar con código</h2>
          <p className="text-sm text-muted">Usa un código que haya entregado el backend (por ejemplo, al elegir «guardar código» al cierre o compartir con la familia después). Retomar no es de solo lectura: el backend prepara el retorno y, si la parte familiar está pendiente, puede continuar con los dilemas de familia (integración completa en 04.4.7).</p>
          <RetomarForm key={sesion === null ? 'formulario' : 'oculto'} onRetomar={retomar} />
        </section>
      </div>
    </main>
  )
}
