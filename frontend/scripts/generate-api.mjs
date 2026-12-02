import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const source = new URL('../contracts/d301f24/openapi.json', import.meta.url)
const target = new URL('../src/shared/api/tipos.ts', import.meta.url)
const cli = new URL('../node_modules/openapi-typescript/bin/cli.js', import.meta.url)
const schema = JSON.parse(await readFile(source, 'utf8'))
// 7.4.4 omite patternProperties. Proyección exclusiva para TypeScript:
// los valores se derivan del esquema; la expresión de claves se valida en runtime.
const notes = schema.components.schemas.Respuesta.properties.valor.anyOf.find(s => s.type === 'object')
const patterns = Object.entries(notes.patternProperties ?? {})
if (patterns.length !== 1 || patterns[0][0] !== '^[a-z0-9_]{1,40}$' || notes.additionalProperties !== undefined) {
  throw new Error('Cambió el esquema de notas: revisar la proyección de generación.')
}
notes.additionalProperties = patterns[0][1]
const generated = execFileSync(process.execPath, [fileURLToPath(cli), '--default-non-nullable', 'false'], {
  encoding: 'utf8', input: JSON.stringify(schema),
})
if (process.argv.includes('--check')) {
  const current = await readFile(target, 'utf8')
  if (current.replaceAll('\r\n', '\n') !== generated.replaceAll('\r\n', '\n')) {
    throw new Error('Tipos OpenAPI desactualizados. Ejecuta npm run api:generate.')
  }
  console.log('Tipos OpenAPI reproducibles: sin diferencias.')
} else {
  await mkdir(new URL('.', target), { recursive: true })
  await writeFile(target, generated)
}
