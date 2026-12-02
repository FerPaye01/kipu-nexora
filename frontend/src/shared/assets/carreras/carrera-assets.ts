/**
 * Recursos visuales de carreras (04.5.4). Datos copiados LITERALMENTE de `backend/data/manantial-carreras.csv`
 * (id, nombre, tipo, area); una prueba verifica que coinciden. No añadir carreras que no estén en el CSV.
 * Las ilustraciones (estilo B+D, 3D cinematográfico) serán generadas con IA y entregadas por separado;
 * mientras falten, `resolverImagenCarrera` devuelve estado `pendiente` y la interfaz usa su fallback.
 */
export type CarreraVisual = { nombre: string; tipo: string; area: string; archivo: string; concepto: string }

export const CARRERAS_VISUALES = {
  C01: { nombre: 'Ingeniería de Sistemas', tipo: 'Carrera universitaria', area: 'Tecnología', archivo: 'c01-ingenieria-de-sistemas.webp', concepto: 'Estudiante frente a un tablero de sistemas conectados, con diagramas de flujo luminosos que flotan sobre el escritorio.' },
  C02: { nombre: 'Ciencia de Datos', tipo: 'Carrera universitaria', area: 'Tecnología', archivo: 'c02-ciencia-de-datos.webp', concepto: 'Joven explorando visualizaciones de datos tridimensionales que forman patrones sobre una mesa de trabajo.' },
  C03: { nombre: 'Ingeniería de Software', tipo: 'Carrera universitaria', area: 'Tecnología', archivo: 'c03-ingenieria-de-software.webp', concepto: 'Equipo pequeño revisando una aplicación en varias pantallas, con bloques de código que se ensamblan en el aire.' },
  C04: { nombre: 'Ciberseguridad', tipo: 'Carrera universitaria', area: 'Tecnología', archivo: 'c04-ciberseguridad.webp', concepto: 'Analista ante un escudo digital translúcido que protege una red de nodos, en una sala de monitoreo serena.' },
  C05: { nombre: 'Ingeniería Electrónica', tipo: 'Carrera universitaria', area: 'Ingeniería', archivo: 'c05-ingenieria-electronica.webp', concepto: 'Manos ensamblando una placa electrónica con componentes iluminados y un osciloscopio al fondo.' },
  C06: { nombre: 'Ingeniería Industrial', tipo: 'Carrera universitaria', area: 'Ingeniería', archivo: 'c06-ingenieria-industrial.webp', concepto: 'Planta de producción ordenada, con flujos de proceso señalizados y una persona planificando en una tableta.' },
  C07: { nombre: 'Ingeniería Civil', tipo: 'Carrera universitaria', area: 'Ingeniería', archivo: 'c07-ingenieria-civil.webp', concepto: 'Estudiante con casco revisando la maqueta de un puente frente a una obra en construcción al atardecer.' },
  C08: { nombre: 'Ingeniería Mecánica', tipo: 'Carrera universitaria', area: 'Ingeniería', archivo: 'c08-ingenieria-mecanica.webp', concepto: 'Engranajes y un motor seccionado sobre un banco de taller, con una persona midiendo una pieza.' },
  C09: { nombre: 'Ingeniería Ambiental', tipo: 'Carrera universitaria', area: 'Ingeniería', archivo: 'c09-ingenieria-ambiental.webp', concepto: 'Joven tomando muestras de agua junto a un río andino, con indicadores ambientales superpuestos.' },
  C10: { nombre: 'Ingeniería de Minas', tipo: 'Carrera universitaria', area: 'Ingeniería', archivo: 'c10-ingenieria-de-minas.webp', concepto: 'Maqueta de una operación minera con equipo de seguridad y planos de planeamiento sobre la mesa.' },
  C11: { nombre: 'Medicina Humana', tipo: 'Carrera universitaria', area: 'Salud', archivo: 'c11-medicina-humana.webp', concepto: 'Profesional de la salud con estetoscopio en un consultorio luminoso, atendiendo con calma.' },
  C12: { nombre: 'Enfermería', tipo: 'Carrera universitaria', area: 'Salud', archivo: 'c12-enfermeria.webp', concepto: 'Profesional de enfermería acompañando a un paciente en un ambiente hospitalario cálido.' },
  C13: { nombre: 'Psicología', tipo: 'Carrera universitaria', area: 'Salud', archivo: 'c13-psicologia.webp', concepto: 'Sesión de escucha en un espacio acogedor, con dos sillas y una libreta, que transmite confianza.' },
  C14: { nombre: 'Odontología', tipo: 'Carrera universitaria', area: 'Salud', archivo: 'c14-odontologia.webp', concepto: 'Consultorio odontológico moderno con un modelo dental y herramientas ordenadas.' },
  C15: { nombre: 'Nutrición y Dietética', tipo: 'Carrera universitaria', area: 'Salud', archivo: 'c15-nutricion-y-dietetica.webp', concepto: 'Mesa con alimentos frescos peruanos y una persona preparando un plan nutricional.' },
  C16: { nombre: 'Administración', tipo: 'Carrera universitaria', area: 'Negocios', archivo: 'c16-administracion.webp', concepto: 'Joven dirigiendo una reunión breve con un tablero de tareas y gráficos de gestión.' },
  C17: { nombre: 'Contabilidad', tipo: 'Carrera universitaria', area: 'Negocios', archivo: 'c17-contabilidad.webp', concepto: 'Escritorio con libros contables, calculadora y hojas de cálculo proyectadas en una pantalla.' },
  C18: { nombre: 'Economía', tipo: 'Carrera universitaria', area: 'Negocios', archivo: 'c18-economia.webp', concepto: 'Gráficos económicos flotando sobre una ciudad, con una persona analizando tendencias.' },
  C19: { nombre: 'Marketing', tipo: 'Carrera universitaria', area: 'Negocios', archivo: 'c19-marketing.webp', concepto: 'Equipo creativo armando una campaña con tarjetas de ideas y pantallas de redes sociales.' },
  C20: { nombre: 'Negocios Internacionales', tipo: 'Carrera universitaria', area: 'Negocios', archivo: 'c20-negocios-internacionales.webp', concepto: 'Puerto con contenedores al fondo y una persona revisando rutas comerciales en un mapa.' },
  C21: { nombre: 'Derecho', tipo: 'Carrera universitaria', area: 'Sociales y comunicación', archivo: 'c21-derecho.webp', concepto: 'Biblioteca jurídica con una balanza de la justicia y una persona preparando un caso.' },
  C22: { nombre: 'Ciencias de la Comunicación', tipo: 'Carrera universitaria', area: 'Sociales y comunicación', archivo: 'c22-ciencias-de-la-comunicacion.webp', concepto: 'Set de grabación con cámara, micrófono y una persona presentando una noticia.' },
  C23: { nombre: 'Educación', tipo: 'Carrera universitaria', area: 'Sociales y comunicación', archivo: 'c23-educacion.webp', concepto: 'Aula luminosa con docente y estudiantes trabajando en grupo alrededor de una mesa.' },
  C24: { nombre: 'Trabajo Social', tipo: 'Carrera universitaria', area: 'Sociales y comunicación', archivo: 'c24-trabajo-social.webp', concepto: 'Persona coordinando una actividad comunitaria en un centro barrial.' },
  C25: { nombre: 'Arquitectura', tipo: 'Carrera universitaria', area: 'Arte y diseño', archivo: 'c25-arquitectura.webp', concepto: 'Maqueta arquitectónica con luz natural, planos y una persona ajustando un modelo 3D.' },
  C26: { nombre: 'Diseño Gráfico', tipo: 'Carrera universitaria', area: 'Arte y diseño', archivo: 'c26-diseno-grafico.webp', concepto: 'Estudio creativo con tableta gráfica, paleta de colores y bocetos de identidad visual.' },
  C27: { nombre: 'Desarrollo de Software', tipo: 'Programa técnico', area: 'Tecnología', archivo: 'c27-desarrollo-de-software.webp', concepto: 'Joven programando una aplicación, con componentes de interfaz que se ensamblan en la pantalla.' },
  C28: { nombre: 'Redes y Computación en la Nube', tipo: 'Programa técnico', area: 'Tecnología', archivo: 'c28-redes-y-computacion-en-la-nube.webp', concepto: 'Rack de servidores con nubes estilizadas y cables organizados que conectan redes.' },
  C29: { nombre: 'Soporte de Tecnologías de la Información', tipo: 'Programa técnico', area: 'Tecnología', archivo: 'c29-soporte-de-tecnologias-de-la-informacion.webp', concepto: 'Mesa de ayuda con una persona resolviendo un problema técnico junto a una computadora abierta.' },
  C30: { nombre: 'Diseño y Desarrollo Web', tipo: 'Programa técnico', area: 'Tecnología', archivo: 'c30-diseno-y-desarrollo-web.webp', concepto: 'Pantalla dividida entre el diseño de una página web y su código, con elementos que encajan.' },
  C31: { nombre: 'Electrónica y Automatización Industrial', tipo: 'Programa técnico', area: 'Industria', archivo: 'c31-electronica-y-automatizacion-industrial.webp', concepto: 'Línea de automatización con brazo robótico y un tablero de control industrial.' },
  C32: { nombre: 'Mecatrónica Automotriz', tipo: 'Programa técnico', area: 'Industria', archivo: 'c32-mecatronica-automotriz.webp', concepto: 'Taller automotriz con un vehículo y un escáner de diagnóstico conectado.' },
  C33: { nombre: 'Electricidad Industrial', tipo: 'Programa técnico', area: 'Industria', archivo: 'c33-electricidad-industrial.webp', concepto: 'Tablero eléctrico industrial abierto, con equipo de protección y herramientas de medición.' },
  C34: { nombre: 'Enfermería Técnica', tipo: 'Programa técnico', area: 'Salud', archivo: 'c34-enfermeria-tecnica.webp', concepto: 'Técnico de salud preparando un control en una posta comunitaria.' },
  C35: { nombre: 'Gastronomía', tipo: 'Programa técnico', area: 'Servicios', archivo: 'c35-gastronomia.webp', concepto: 'Cocina profesional con un plato peruano emplatado y utensilios en movimiento.' },
  C36: { nombre: 'Administración de Empresas (técnica)', tipo: 'Programa técnico', area: 'Negocios', archivo: 'c36-administracion-de-empresas-tecnica.webp', concepto: 'Pequeño negocio con caja, agenda y una persona organizando inventario y ventas.' },
  C37: { nombre: 'Contabilidad (técnica)', tipo: 'Programa técnico', area: 'Negocios', archivo: 'c37-contabilidad-tecnica.webp', concepto: 'Escritorio con comprobantes ordenados, planilla y calculadora en una oficina pequeña.' },
  C38: { nombre: 'Logística y Operaciones', tipo: 'Programa técnico', area: 'Negocios', archivo: 'c38-logistica-y-operaciones.webp', concepto: 'Almacén ordenado con estanterías, cajas etiquetadas y un lector de códigos.' },
  C39: { nombre: 'Marketing Digital y Publicidad', tipo: 'Programa técnico', area: 'Arte y diseño', archivo: 'c39-marketing-digital-y-publicidad.webp', concepto: 'Estudio de contenido con teléfono en trípode, luces y métricas de campaña en pantalla.' },
  C40: { nombre: 'Turismo y Hotelería', tipo: 'Programa técnico', area: 'Servicios', archivo: 'c40-turismo-y-hoteleria.webp', concepto: 'Recepción de hotel con vista a un paisaje peruano y una persona orientando a viajeros.' },
} as const satisfies Record<string, CarreraVisual>

export type CareerId = keyof typeof CARRERAS_VISUALES
export const CAREER_IDS = Object.keys(CARRERAS_VISUALES) as CareerId[]

export type ImagenCarrera =
  | { estado: 'disponible'; careerId: CareerId; src: string; area: string }
  | { estado: 'pendiente'; careerId: CareerId; area: string }
  | { estado: 'desconocida'; careerId: string }

export const esCareerId = (id: string): id is CareerId => Object.hasOwn(CARRERAS_VISUALES, id)

/** Asocia los archivos encontrados (`./archivo.webp` → URL) con cada carrera. Puro: facilita las pruebas. */
export function crearResolver(urls: Record<string, string>) {
  return (careerId: string): ImagenCarrera => {
    if (!esCareerId(careerId)) return { estado: 'desconocida', careerId }
    const { archivo, area } = CARRERAS_VISUALES[careerId]
    const src = urls[`./${archivo}`]
    return src ? { estado: 'disponible', careerId, src, area } : { estado: 'pendiente', careerId, area }
  }
}

// La glob solo incluye archivos existentes (no se importan imágenes ausentes) y entrega URLs, no bytes:
// cada imagen se descarga solo cuando un <img loading="lazy"> la muestra.
const encontrados = import.meta.glob<string>('./*.webp', { eager: true, query: '?url', import: 'default' })

/** Resolución por `career_id`. Un id fuera del catálogo devuelve `desconocida`; nunca se adivina una imagen. */
export const resolverImagenCarrera = crearResolver(encontrados)
