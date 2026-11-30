import { useState } from 'react'
import { Button, Card, Checkbox, Description, FieldError, Input, Label, ProgressBar, Radio, RadioGroup, TextField } from '@heroui/react'
import { ConversationBubble } from '@/shared/ui/ConversationBubble'
import { OptionCard } from '@/shared/ui/OptionCard'
import { NexiAvatar } from '@/shared/ui/NexiAvatar'
import { ContentState } from '@/shared/ui/ContentState'

export function ComponentCatalog() {
  const [selected, setSelected] = useState(false)
  const [progress, setProgress] = useState(25)
  const [retried, setRetried] = useState(false)
  return (
    <div className="space-y-10">
      <section aria-labelledby="fields-title" className="space-y-6">
        <h2 id="fields-title" className="text-2xl font-bold">04 / Campos y selección</h2>
        <Card className="border border-border bg-surface p-6">
          <Card.Header><Card.Title>Muestras de formulario</Card.Title><Card.Description>No ingreses datos personales. Todo es temporal.</Card.Description></Card.Header>
          <Card.Content className="grid gap-6 sm:grid-cols-2">
            <TextField><Label>Texto de prueba</Label><Input placeholder="Escribe una palabra ficticia" /><Description>No se guarda ni se envía.</Description></TextField>
            <TextField isInvalid><Label>Campo con error</Label><Input defaultValue="Muestra" /><FieldError>Mensaje de error de demostración.</FieldError></TextField>
            <TextField isDisabled><Label>Campo no disponible</Label><Input defaultValue="Deshabilitado" /></TextField>
            <Checkbox><Checkbox.Content><Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>Activar muestra</Checkbox.Content></Checkbox>
            <RadioGroup defaultValue="compact" aria-label="Densidad de muestra">
              <Label>Densidad de muestra</Label>
              <Radio value="compact"><Radio.Content><Radio.Control><Radio.Indicator /></Radio.Control>Compacta</Radio.Content></Radio>
              <Radio value="wide"><Radio.Content><Radio.Control><Radio.Indicator /></Radio.Control>Amplia</Radio.Content></Radio>
            </RadioGroup>
          </Card.Content>
        </Card>
        <fieldset className="space-y-4">
          <legend className="mb-3 font-semibold">Tarjetas de opciones · selección múltiple</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <OptionCard value="a" label="Opción de muestra" description="Selecciona con clic o barra espaciadora." checked={selected} onChange={setSelected} />
            <OptionCard value="b" label="Opción no disponible" description="Estado deshabilitado." checked={false} onChange={() => {}} disabled />
          </div>
        </fieldset>
      </section>
      <section aria-labelledby="conversation-title" className="space-y-4">
        <h2 id="conversation-title" className="text-2xl font-bold">05 / Conversación y compañía</h2>
        <ConversationBubble sender="nexi">Hola. Esta es una muestra de conversación.</ConversationBubble>
        <ConversationBubble sender="user">Estoy explorando los componentes.</ConversationBubble>
        <ConversationBubble sender="system">Demostración local: no hay una sesión activa.</ConversationBubble>
        <p className="pt-4 text-sm text-muted">Dirección propuesta: criatura humanoide con inspiración andina. Aprobación individual; consenso de KIPU LABS pendiente. Estos iconos no representan el diseño final.</p>
        <div className="grid grid-cols-2 gap-6 pt-4 sm:grid-cols-3 lg:grid-cols-6">
          {(['bienvenida', 'conversación', 'análisis', 'descubrimiento', 'celebración', 'acompañamiento'] as const).map(state => <NexiAvatar key={state} state={state} />)}
        </div>
      </section>
      <section aria-labelledby="states-title" className="space-y-6">
        <h2 id="states-title" className="text-2xl font-bold">06 / Progreso y estados</h2>
        <ProgressBar value={progress}><Label>Progreso de demostración</Label><ProgressBar.Output /><ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track></ProgressBar>
        <Button variant="secondary" onPress={() => setProgress(progress >= 100 ? 0 : progress + 25)}>Avanzar muestra</Button>
        <div className="grid gap-4 lg:grid-cols-3">
          <ContentState kind="loading" title="Preparando muestra" description="Indicador visual; no hay una petición en curso." />
          <ContentState kind="empty" title="Todavía no hay elementos" description="Aquí aparecerá el contenido cuando esté disponible." />
          {retried ? <ContentState kind="empty" title="Reintento demostrado" description="Acción local completada, sin conexión a servicios." /> :
            <ContentState kind="error" title="No se pudo mostrar la muestra" description="Puedes probar de nuevo." onRetry={() => setRetried(true)} />}
        </div>
        {retried && <Button variant="outline" onPress={() => setRetried(false)}>Restaurar error de muestra</Button>}
      </section>
    </div>
  )
}
