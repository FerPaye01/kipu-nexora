import { ConversationBubble } from '@/shared/ui/ConversationBubble'
import type { MensajeVista } from '../model/vista'

/** Registro de la sesión (solo en memoria). `role=log` anuncia los mensajes nuevos con cortesía. */
export function ConversationLog({ mensajes }: { mensajes: MensajeVista[] }) {
  return (
    <div role="log" aria-live="polite" aria-label="Conversación con NEXI" className="flex flex-col gap-3">
      {mensajes.map(m => <ConversationBubble key={m.id} sender={m.emisor}>{m.texto}</ConversationBubble>)}
    </div>
  )
}
