import { describe, expect, it } from 'vitest'
import csvOficial from '../../../../../backend/data/manantial-carreras.csv?raw'
import { CAREER_IDS, CARRERAS_VISUALES, crearResolver, esCareerId, resolverImagenCarrera } from './carrera-assets'

/** El CSV oficial no usa comillas; se lee como UTF-8 con BOM (CLAUDE.md). */
function leerCsv(texto: string) {
  const [cabecera, ...filas] = (texto.charCodeAt(0) === 0xfeff ? texto.slice(1) : texto).trim().split(/\r?\n/)
  const columnas = cabecera!.split(',')
  return filas.map(f => Object.fromEntries(f.split(',').map((v, i) => [columnas[i]!, v])))
}

describe('Manifiesto de recursos visuales de carreras', () => {
  const oficiales = leerCsv(csvOficial)

  it('coincide exactamente con el CSV oficial: mismos ids, nombres, tipos y áreas, sin carreras extra', () => {
    expect(oficiales).toHaveLength(40)
    expect(CAREER_IDS).toEqual(oficiales.map(r => r.id))
    for (const r of oficiales) {
      const v = CARRERAS_VISUALES[r.id as keyof typeof CARRERAS_VISUALES]
      expect({ nombre: v.nombre, tipo: v.tipo, area: v.area }).toEqual({ nombre: r.nombre, tipo: r.tipo, area: r.area })
    }
  })

  it('cada carrera tiene un nombre de archivo WebP único, ASCII y con su id, y un concepto visual', () => {
    const archivos = CAREER_IDS.map(id => CARRERAS_VISUALES[id].archivo)
    expect(new Set(archivos).size).toBe(40)
    for (const id of CAREER_IDS) {
      expect(CARRERAS_VISUALES[id].archivo).toMatch(new RegExp(`^${id.toLowerCase()}-[a-z0-9-]+\\.webp$`))
      expect(CARRERAS_VISUALES[id].concepto.length).toBeGreaterThan(20)
    }
  })

  it('21 ilustraciones disponibles (piloto 04.5.4 + lote del equipo); el resto pendiente con su área para el fallback', () => {
    const disponibles = CAREER_IDS.filter(id => resolverImagenCarrera(id).estado === 'disponible')
    expect(disponibles).toEqual(['C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08', 'C09', 'C10', 'C11', 'C12', 'C13', 'C14', 'C15',
      'C27', 'C28', 'C29', 'C30', 'C31', 'C34'])
    for (const id of disponibles) expect(resolverImagenCarrera(id)).toMatchObject({ src: expect.stringMatching(/\.webp/), area: CARRERAS_VISUALES[id].area })
    for (const id of CAREER_IDS.filter(i => !disponibles.includes(i)))
      expect(resolverImagenCarrera(id)).toEqual({ estado: 'pendiente', careerId: id, area: CARRERAS_VISUALES[id].area })
  })

  it('resuelve imágenes disponibles por career_id y no adivina ids desconocidos', () => {
    const resolver = crearResolver({ './c27-desarrollo-de-software.webp': '/assets/c27.webp' })
    expect(resolver('C27')).toEqual({ estado: 'disponible', careerId: 'C27', src: '/assets/c27.webp', area: 'Tecnología' })
    expect(resolver('C01').estado).toBe('pendiente')
    expect(resolver('C99')).toEqual({ estado: 'desconocida', careerId: 'C99' })
    expect(resolver('c27')).toEqual({ estado: 'desconocida', careerId: 'c27' })
    expect(esCareerId('toString')).toBe(false)
  })
})
