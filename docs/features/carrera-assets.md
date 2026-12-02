# Catálogo de recursos visuales de carreras (04.5.4)

> **Estado:** **21 de 40 ilustraciones disponibles** y 19 pendientes, que usan el fallback por área. Disponibles: C01–C15, C27–C31 y C34. Pendientes: C16–C26, C32, C33 y C35–C40. Ver la sección «Lote del equipo · 02/12/2026».
>
> Anterior: piloto 04.5.4 con 6 ilustraciones (C01–C04, C27 y C28). `RecommendationCard` las muestra por `career_id` mediante `CarreraImagen`.

## Piloto 04.5.4 · 30/11/2026

- **Originales:** seis PNG de 1672 × 941 px en `D:\Hackathon Hack[CIS] UNI\carreras-originales\`, fuera del repositorio y sin modificar.
- **Correspondencia:** los nombres de archivo eran descriptivos, así que se asignaron por su contenido frente al concepto de cada carrera.
  - Los sufijos -1 a -4 son C01–C04.
  - El -5 («Desarrollador peruano en espacio creativo») es C27 y el -6 («Innovación en la nube peruana») es C28. Su número no corresponde a C05 ni a C06, cuyo contenido no coincide.
- **Conversión:** con Pillow, ya disponible. Recorte centrado tipo *cover* a 640 × 360 px y WebP con pérdida, calidad 85 y `method=6`.

| Archivo | Original (PNG) | Optimizado (WebP) |
|---|---|---|
| c01-ingenieria-de-sistemas.webp | 2158,9 kB | 47,7 kB |
| c02-ciencia-de-datos.webp | 2200,4 kB | 48,8 kB |
| c03-ingenieria-de-software.webp | 2353,9 kB | 54,4 kB |
| c04-ciberseguridad.webp | 2172,1 kB | 46,6 kB |
| c27-desarrollo-de-software.webp | 2200,3 kB | 48,9 kB |
| c28-redes-y-computacion-en-la-nube.webp | 2230,2 kB | 48,4 kB |
| **Total** | **13 315,8 kB** | **294,8 kB** |

- **Integración:** `CarreraImagen` es una cabecera 16:9 decorativa (`aria-hidden`) con tamaño reservado (`aspect-video`, `width=640` y `height=360`), `object-cover`, `loading="lazy"` y `decoding="async"`.
  - Una carrera pendiente usa un fallback por área: degradado con tokens y el icono del área.
  - Un id desconocido o un error de carga usan el fallback genérico.
- **Laboratorio:** la opción «Recursos visuales de las 40 carreras» de `#/dev/recomendaciones` muestra el catálogo oficial (no son recomendaciones), el recuento de disponibles y ambos fallbacks genéricos.

## Lote del equipo · 02/12/2026

- **Fuente:** `NEXORA-ilustraciones-optimizadas.zip`, procesado fuera del repositorio, ni el ZIP ni los descartes entran en Git. Formato WebP con calidad 85, máximo 1200 px y sin recorte; los archivos incorporados miden 1200 × 670.
- **Integradas (15):**
  - C05–C15, C29, C30 y C34: su nombre y su contenido coinciden con el catálogo.
  - C31: el original se llamaba `c31-ingenieria-industrial`, con otra numeración. Se asignó por su contenido, una línea de automatización.
- **Descartadas:**
  - `c32`, `c33` y `c35`: su contenido no corresponde a la carrera de su número en el catálogo.
  - Las 35 fotografías de `por-verificar/`: procedencia y licencia desconocidas, otro estilo, marcas comerciales y personas identificables. Ver `frontend/public/licenses/carreras-ilustraciones.md`.
- **Mecanismo:** `carrera-assets.ts` no cambia. La glob detecta los archivos por su nombre de manifiesto y las imágenes se cargan con `loading="lazy"`.

## Fuente y reglas

- **Fuente única:** `backend/data/manantial-carreras.csv`, leído como UTF-8 con BOM. Los campos `id`, `nombre`, `tipo` y `area` están copiados tal cual en `frontend/src/shared/assets/carreras/carrera-assets.ts`, y una prueba verifica que coinciden con el CSV. No se añaden carreras fuera del CSV.
- **Resolución:** se hace por `career_id`, que es el campo de la recomendación en el contrato v0.2.
  - `disponible`: existe la imagen.
  - `pendiente`: la carrera es del catálogo, pero falta la imagen. La interfaz usará un fallback por `area`.
  - `desconocida`: el id no está en el catálogo. No se adivina una imagen.
- **Archivos:** `frontend/src/shared/assets/carreras/`, en WebP, con el nombre exacto de la tabla (`cNN-nombre-sin-tildes.webp`). La glob de Vite solo incluye los archivos existentes. Vite añade un hash, pero **no comprime**: hay que entregar las imágenes ya optimizadas.
- **Carga diferida:** el manifiesto solo contiene URLs. Las imágenes se mostrarán con `<img loading="lazy" decoding="async">` y dimensiones fijas.
- **Accesibilidad:** cada imagen es decorativa (`alt=""`). El nombre de la carrera aparece siempre como texto.

## Estilo aprobado (B+D)

Ilustración 3D cinematográfica con identidad Human-Centered Premium:
- Luz cálida, profundidad de campo suave y paleta coherente con los tokens (violeta, lavanda y melocotón).
- Personas jóvenes y diversas en contextos peruanos plausibles, sin estereotipos de género.
- Sin personas reales, marcas, logotipos, texto legible ni uniformes institucionales identificables.
- Debe funcionar en ambos temas: fondo integrado y sin bordes blancos.
- La imagen ilustra un ambiente de trabajo posible; **no** comunica salarios, prestigio ni probabilidad de éxito.

**Entrega sugerida** (a confirmar al optimizar): 16:9 o 4:3, unos 960 px de ancho, WebP con pérdida (calidad ~80) y un peso orientativo de 60 a 120 kB por imagen.

## Catálogo completo (40 carreras)

| ID | Nombre oficial | Tipo | Área | Archivo WebP | Concepto visual | Estado |
|---|---|---|---|---|---|---|
| C01 | Ingeniería de Sistemas | Carrera universitaria | Tecnología | `c01-ingenieria-de-sistemas.webp` | Estudiante frente a un tablero de sistemas conectados, con diagramas de flujo luminosos que flotan sobre el escritorio. | **Disponible** |
| C02 | Ciencia de Datos | Carrera universitaria | Tecnología | `c02-ciencia-de-datos.webp` | Joven explorando visualizaciones de datos tridimensionales que forman patrones sobre una mesa de trabajo. | **Disponible** |
| C03 | Ingeniería de Software | Carrera universitaria | Tecnología | `c03-ingenieria-de-software.webp` | Equipo pequeño revisando una aplicación en varias pantallas, con bloques de código que se ensamblan en el aire. | **Disponible** |
| C04 | Ciberseguridad | Carrera universitaria | Tecnología | `c04-ciberseguridad.webp` | Analista ante un escudo digital translúcido que protege una red de nodos, en una sala de monitoreo serena. | **Disponible** |
| C05 | Ingeniería Electrónica | Carrera universitaria | Ingeniería | `c05-ingenieria-electronica.webp` | Manos ensamblando una placa electrónica con componentes iluminados y un osciloscopio al fondo. | Pendiente |
| C06 | Ingeniería Industrial | Carrera universitaria | Ingeniería | `c06-ingenieria-industrial.webp` | Planta de producción ordenada, con flujos de proceso señalizados y una persona planificando en una tableta. | Pendiente |
| C07 | Ingeniería Civil | Carrera universitaria | Ingeniería | `c07-ingenieria-civil.webp` | Estudiante con casco revisando la maqueta de un puente frente a una obra en construcción al atardecer. | Pendiente |
| C08 | Ingeniería Mecánica | Carrera universitaria | Ingeniería | `c08-ingenieria-mecanica.webp` | Engranajes y un motor seccionado sobre un banco de taller, con una persona midiendo una pieza. | Pendiente |
| C09 | Ingeniería Ambiental | Carrera universitaria | Ingeniería | `c09-ingenieria-ambiental.webp` | Joven tomando muestras de agua junto a un río andino, con indicadores ambientales superpuestos. | Pendiente |
| C10 | Ingeniería de Minas | Carrera universitaria | Ingeniería | `c10-ingenieria-de-minas.webp` | Maqueta de una operación minera con equipo de seguridad y planos de planeamiento sobre la mesa. | Pendiente |
| C11 | Medicina Humana | Carrera universitaria | Salud | `c11-medicina-humana.webp` | Profesional de la salud con estetoscopio en un consultorio luminoso, atendiendo con calma. | Pendiente |
| C12 | Enfermería | Carrera universitaria | Salud | `c12-enfermeria.webp` | Profesional de enfermería acompañando a un paciente en un ambiente hospitalario cálido. | Pendiente |
| C13 | Psicología | Carrera universitaria | Salud | `c13-psicologia.webp` | Sesión de escucha en un espacio acogedor, con dos sillas y una libreta, que transmite confianza. | Pendiente |
| C14 | Odontología | Carrera universitaria | Salud | `c14-odontologia.webp` | Consultorio odontológico moderno con un modelo dental y herramientas ordenadas. | Pendiente |
| C15 | Nutrición y Dietética | Carrera universitaria | Salud | `c15-nutricion-y-dietetica.webp` | Mesa con alimentos frescos peruanos y una persona preparando un plan nutricional. | Pendiente |
| C16 | Administración | Carrera universitaria | Negocios | `c16-administracion.webp` | Joven dirigiendo una reunión breve con un tablero de tareas y gráficos de gestión. | Pendiente |
| C17 | Contabilidad | Carrera universitaria | Negocios | `c17-contabilidad.webp` | Escritorio con libros contables, calculadora y hojas de cálculo proyectadas en una pantalla. | Pendiente |
| C18 | Economía | Carrera universitaria | Negocios | `c18-economia.webp` | Gráficos económicos flotando sobre una ciudad, con una persona analizando tendencias. | Pendiente |
| C19 | Marketing | Carrera universitaria | Negocios | `c19-marketing.webp` | Equipo creativo armando una campaña con tarjetas de ideas y pantallas de redes sociales. | Pendiente |
| C20 | Negocios Internacionales | Carrera universitaria | Negocios | `c20-negocios-internacionales.webp` | Puerto con contenedores al fondo y una persona revisando rutas comerciales en un mapa. | Pendiente |
| C21 | Derecho | Carrera universitaria | Sociales y comunicación | `c21-derecho.webp` | Biblioteca jurídica con una balanza de la justicia y una persona preparando un caso. | Pendiente |
| C22 | Ciencias de la Comunicación | Carrera universitaria | Sociales y comunicación | `c22-ciencias-de-la-comunicacion.webp` | Set de grabación con cámara, micrófono y una persona presentando una noticia. | Pendiente |
| C23 | Educación | Carrera universitaria | Sociales y comunicación | `c23-educacion.webp` | Aula luminosa con docente y estudiantes trabajando en grupo alrededor de una mesa. | Pendiente |
| C24 | Trabajo Social | Carrera universitaria | Sociales y comunicación | `c24-trabajo-social.webp` | Persona coordinando una actividad comunitaria en un centro barrial. | Pendiente |
| C25 | Arquitectura | Carrera universitaria | Arte y diseño | `c25-arquitectura.webp` | Maqueta arquitectónica con luz natural, planos y una persona ajustando un modelo 3D. | Pendiente |
| C26 | Diseño Gráfico | Carrera universitaria | Arte y diseño | `c26-diseno-grafico.webp` | Estudio creativo con tableta gráfica, paleta de colores y bocetos de identidad visual. | Pendiente |
| C27 | Desarrollo de Software | Programa técnico | Tecnología | `c27-desarrollo-de-software.webp` | Joven programando una aplicación, con componentes de interfaz que se ensamblan en la pantalla. | **Disponible** |
| C28 | Redes y Computación en la Nube | Programa técnico | Tecnología | `c28-redes-y-computacion-en-la-nube.webp` | Rack de servidores con nubes estilizadas y cables organizados que conectan redes. | **Disponible** |
| C29 | Soporte de Tecnologías de la Información | Programa técnico | Tecnología | `c29-soporte-de-tecnologias-de-la-informacion.webp` | Mesa de ayuda con una persona resolviendo un problema técnico junto a una computadora abierta. | Pendiente |
| C30 | Diseño y Desarrollo Web | Programa técnico | Tecnología | `c30-diseno-y-desarrollo-web.webp` | Pantalla dividida entre el diseño de una página web y su código, con elementos que encajan. | Pendiente |
| C31 | Electrónica y Automatización Industrial | Programa técnico | Industria | `c31-electronica-y-automatizacion-industrial.webp` | Línea de automatización con brazo robótico y un tablero de control industrial. | Pendiente |
| C32 | Mecatrónica Automotriz | Programa técnico | Industria | `c32-mecatronica-automotriz.webp` | Taller automotriz con un vehículo y un escáner de diagnóstico conectado. | Pendiente |
| C33 | Electricidad Industrial | Programa técnico | Industria | `c33-electricidad-industrial.webp` | Tablero eléctrico industrial abierto, con equipo de protección y herramientas de medición. | Pendiente |
| C34 | Enfermería Técnica | Programa técnico | Salud | `c34-enfermeria-tecnica.webp` | Técnico de salud preparando un control en una posta comunitaria. | Pendiente |
| C35 | Gastronomía | Programa técnico | Servicios | `c35-gastronomia.webp` | Cocina profesional con un plato peruano emplatado y utensilios en movimiento. | Pendiente |
| C36 | Administración de Empresas (técnica) | Programa técnico | Negocios | `c36-administracion-de-empresas-tecnica.webp` | Pequeño negocio con caja, agenda y una persona organizando inventario y ventas. | Pendiente |
| C37 | Contabilidad (técnica) | Programa técnico | Negocios | `c37-contabilidad-tecnica.webp` | Escritorio con comprobantes ordenados, planilla y calculadora en una oficina pequeña. | Pendiente |
| C38 | Logística y Operaciones | Programa técnico | Negocios | `c38-logistica-y-operaciones.webp` | Almacén ordenado con estanterías, cajas etiquetadas y un lector de códigos. | Pendiente |
| C39 | Marketing Digital y Publicidad | Programa técnico | Arte y diseño | `c39-marketing-digital-y-publicidad.webp` | Estudio de contenido con teléfono en trípode, luces y métricas de campaña en pantalla. | Pendiente |
| C40 | Turismo y Hotelería | Programa técnico | Servicios | `c40-turismo-y-hoteleria.webp` | Recepción de hotel con vista a un paisaje peruano y una persona orientando a viajeros. | Pendiente |

## Procedencia

Ver `frontend/public/licenses/carreras-ilustraciones.md`. No se suponen licencias: la herramienta, la fecha, el autor de la instrucción y los términos de uso se completan al incorporar cada archivo.
