import { useId } from 'react'

/** Patrón geométrico de inspiración andina (rombos escalonados). Decorativo y de baja opacidad. */
export function AndeanPattern({ className = '' }: { className?: string }) {
  const id = useId()
  return (
    <svg aria-hidden="true" focusable="false" className={'pointer-events-none absolute inset-0 size-full text-primary ' + className}>
      <defs>
        <pattern id={id} width="72" height="72" patternUnits="userSpaceOnUse">
          <path d="M36 12h6v6h6v6h6v6h6v12h-6v6h-6v6h-6v6h-12v-6h-6v-6h-6v-6h-6V30h6v-6h6v-6h6v-6z"
            fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M33 33h6v6h-6z" fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}
