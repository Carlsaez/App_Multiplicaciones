import type { FactsMap } from './mastery'

export type StarCount = 0 | 1 | 2 | 3

export type RaceDifficulty = 'easy' | 'normal' | 'hard'

export interface ProgressState {
  version: 1
  childName: string | null
  soundOn: boolean
  tableStars: Record<number, StarCount>
  timeAttackBest: number
  facts: FactsMap
  memoryBestMoves: Record<string, number>
  /** Segundos del mejor cartón completado, por clave `${table}-${size}`. */
  bingoBestTime: Record<string, number>
  /** Máximo de aciertos conseguidos en una ronda de ¿Verdad o mentira? */
  trueFalseBest: number
  /** Carreras ganadas a Numi, por dificultad. */
  raceWins: Record<RaceDifficulty, number>
}

const STORAGE_KEY = 'tablas-magicas:progress:v1'

function defaultProgress(): ProgressState {
  return {
    version: 1,
    childName: null,
    soundOn: true,
    tableStars: {},
    timeAttackBest: 0,
    facts: {},
    memoryBestMoves: {},
    bingoBestTime: {},
    trueFalseBest: 0,
    raceWins: { easy: 0, normal: 0, hard: 0 },
  }
}

function isProgressLike(value: unknown): value is Partial<ProgressState> {
  return typeof value === 'object' && value !== null && 'version' in value
}

export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultProgress()

    const parsed = JSON.parse(raw)
    if (!isProgressLike(parsed) || parsed.version !== 1) {
      return defaultProgress()
    }

    return { ...defaultProgress(), ...parsed }
  } catch {
    // localStorage bloqueado (modo privado) o JSON corrupto: empezamos de cero.
    return defaultProgress()
  }
}

export function saveProgress(state: ProgressState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Sin almacenamiento disponible: la app sigue funcionando en memoria
    // durante la sesión, simplemente no persiste al recargar.
  }
}

export function clearProgress(): ProgressState {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignorar
  }
  return defaultProgress()
}
