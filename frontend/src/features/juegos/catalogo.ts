import { Cable, LayoutGrid, Store } from 'lucide-react'
import type { RetoMeta } from './tipos'

/**
 * Catálogo de miniretos: los tres están disponibles (04.6.2–04.6.4), cada uno con carga diferida.
 * Un reto sin `cargar` se mostraría como pendiente y no podría iniciarse.
 * Contenidos ficticios y orientativos; ninguno mide aptitudes ni sugiere carreras.
 */
export const RETOS: readonly RetoMeta[] = [
  {
    id: 'logica_conecta', titulo: 'Conecta la solución', tipoTarea: 'Lógica',
    descripcion: 'Traza un camino de nodos desde el inicio hasta la meta, esquivando obstáculos. Prueba cómo te sientes razonando paso a paso.',
    instrucciones: [
      'Parte del inicio y elige un nodo unido por una línea; los resaltados son los que puedes conectar.',
      'Usa el ratón, el dedo o el teclado (flechas para moverte, Enter para conectar).',
      'Los nodos bloqueados no se usan. Puedes deshacer, reiniciar o salir cuando quieras.',
    ],
    duracionMin: 4, icono: Cable, tono: 'bg-gradient-to-br from-secondary to-surface', estado: 'disponible', subfase: '04.6.2',
    cargar: () => import('./retos/conecta/LogicaConecta'),
  },
  {
    id: 'espacial_disena', titulo: 'Diseña tu espacio', tipoTarea: 'Diseño espacial',
    descripcion: 'Ubica muebles en una habitación sin chocar y dejando libre la entrada. Prueba cómo te sientes imaginando el espacio.',
    instrucciones: [
      'Elige un mueble y tócalo en una celda, o arrastra los que ya ubicaste.',
      'Con teclado: flechas para mover, R para girar 90°, Enter para colocar y Suprimir para retirar.',
      'No hay una única forma correcta. Puedes reiniciar o salir cuando quieras.',
    ],
    duracionMin: 5, icono: LayoutGrid, tono: 'bg-gradient-to-br from-brand-accent to-surface', estado: 'disponible', subfase: '04.6.3',
    cargar: () => import('./retos/espacio/EspacialDisena'),
  },
  {
    id: 'emprende_primer', titulo: 'Tu primer emprendimiento', tipoTarea: 'Emprendimiento',
    descripcion: 'Con S/ 100 ficticios decide qué productos comprar para vender en un puesto escolar. Prueba cómo te sientes decidiendo con recursos limitados.',
    instrucciones: [
      'Mira el costo, el precio y cuántas personas quieren cada producto.',
      'Elige cantidades con los botones + y − o escribiéndolas; no puedes pasarte del presupuesto.',
      'Abre la tienda para ver qué pasó. No hay una estrategia correcta: puedes probar otra.',
    ],
    duracionMin: 4, icono: Store, tono: 'bg-gradient-to-br from-secondary via-surface to-brand-accent', estado: 'disponible', subfase: '04.6.4',
    cargar: () => import('./retos/emprende/EmprendePrimer'),
  },
]
