import type { ResultadoReto } from './tipos'

/** Integración de resultados: PENDIENTE de acuerdo contractual (challenges.md §7). */
export interface ChallengesAdapter { registrar(resultado: ResultadoReto): Promise<void> }

/** Implementación actual: no hace nada, sin red ni almacenamiento. */
export class LocalChallengesAdapter implements ChallengesAdapter {
  registrar(): Promise<void> { return Promise.resolve() }
}
