/**
 * Perfil vocacional (fase 05): modelos de vista INTERNOS, no DTO del contrato.
 * El adaptador de 04.4 llenará `PerfilVista` desde `updated_profile`; hoy solo hay fixtures P01–P10.
 * Por diseño NO incluye edad, grado, ciudad, preferencia ni preocupación (vocational-profile.md §3).
 */
export const CURSOS = [
  { codigo: 'matematica', etiqueta: 'Matemática' },
  { codigo: 'comunicacion', etiqueta: 'Comunicación' },
  { codigo: 'ciencia_y_tecnologia', etiqueta: 'Ciencia y Tecnología' },
  { codigo: 'ciencias_sociales', etiqueta: 'Ciencias Sociales' },
  { codigo: 'ingles', etiqueta: 'Inglés' },
  { codigo: 'arte_y_cultura', etiqueta: 'Arte y Cultura' },
  { codigo: 'educacion_para_el_trabajo', etiqueta: 'Educación para el Trabajo' },
] as const
export type CursoCodigo = (typeof CURSOS)[number]['codigo']

/** Escala ordinal del contrato (`Perfil.notas`), de menor a mayor. Sin equivalencias numéricas. */
export const LETRAS = ['C', 'B', 'A', 'AD'] as const
export type NotaLetra = (typeof LETRAS)[number]

export type PerfilVista = {
  intereses: readonly string[]
  fortalezas: readonly string[]
  notas: Partial<Record<CursoCodigo, NotaLetra>>
  /** `presupuesto_mensual_soles`: en sesiones es el límite inferior del rango elegido; en P01–P10, el del perfil. */
  presupuestoMensual: number | null
}

/**
 * Elección cerrada del estudiante durante la orientación, conservada solo en memoria.
 * `preguntaId` es el identificador estable (evita duplicados y permite reemplazar); `pregunta`, el texto original recibido.
 */
export type DeclaracionVista = { preguntaId: string; pregunta: string; categoria: 'prioridad' | 'preocupacion' | 'experiencia'; etiquetas: string[] }
