import { useState, type FormEvent } from 'react'
import { Button, Description, FieldError, Input, Label, TextField } from '@heroui/react'
import { History } from 'lucide-react'
import { validarCodigoRetorno } from '../model/retorno'

/**
 * Formulario de reanudación (04.4.6.1). Valida el patrón contractual antes de enviar y bloquea envíos duplicados.
 * No persiste el código ni lo coloca en la URL; `onRetomar` recibe el código normalizado.
 */
export function RetomarForm({ onRetomar, deshabilitado = false }: { onRetomar: (codigo: string) => void; deshabilitado?: boolean }) {
  const [texto, setTexto] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviado, setEnviado] = useState(false)
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (enviado || deshabilitado) return
    const r = validarCodigoRetorno(texto)
    if (!r.ok) { setError(r.motivo); return }
    setError(null)
    setEnviado(true)
    onRetomar(r.codigo)
  }
  return (
    <form noValidate onSubmit={enviar} aria-label="Retomar con código" className="space-y-3">
      <TextField isInvalid={error !== null} value={texto} onChange={v => { setTexto(v); if (error) setError(null) }} isDisabled={enviado || deshabilitado}>
        <Label>Código de retorno</Label>
        <Input maxLength={6} autoComplete="off" autoCorrect="off" autoCapitalize="characters" spellCheck={false} placeholder="Ej.: 6 caracteres" className="font-mono uppercase tracking-[0.2em]" />
        <Description>6 caracteres: letras (sin I ni O) y números del 2 al 9.</Description>
        <FieldError>{error}</FieldError>
      </TextField>
      <Button type="submit" className="rounded-full" isDisabled={enviado || deshabilitado}><History aria-hidden="true" /> {enviado ? 'Retomando…' : 'Retomar orientación'}</Button>
    </form>
  )
}
