import { useState } from 'react'
import { Button } from '@heroui/react'
import { CheckCircle2, Sparkles } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'

export default function App() {
  const [confirmed, setConfirmed] = useState(false)
  const reducedMotion = useReducedMotion()

  return (
    <main className="flex min-h-svh items-center justify-center bg-slate-50 px-5 py-12 text-slate-900">
      <motion.section
        aria-labelledby="titulo"
        initial={reducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10"
      >
        <Sparkles aria-hidden="true" className="mb-5 size-8 text-teal-700" />
        <p className="mb-2 text-sm font-semibold text-teal-800">KIPU LABS · Fase 00.3</p>
        <h1 id="titulo" className="text-3xl font-bold tracking-tight">NEXORA AI</h1>
        <p className="mt-4 leading-relaxed text-slate-600">Orienta, nunca decide. Esta pantalla comprueba la base de la interfaz; todavía no inicia una orientación vocacional.</p>
        <Button className="mt-6" onPress={() => setConfirmed(!confirmed)}>
          <CheckCircle2 aria-hidden="true" className="size-5" />
          {confirmed ? 'Reiniciar comprobación' : 'Comprobar interacción'}
        </Button>
        <p role="status" className="mt-4 min-h-12 text-sm text-slate-700">
          {confirmed ? 'Interacción confirmada. No se han guardado ni enviado datos.' : 'Prueba local sin conexión al backend ni datos personales.'}
        </p>
      </motion.section>
    </main>
  )
}
