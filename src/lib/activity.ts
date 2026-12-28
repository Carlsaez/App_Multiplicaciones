import { TABLES, playable } from './tables.js'
import { factKey } from './mastery.js'

export const gameNames = {
  exam: 'Examen',
  dragons: 'Dragones bebé',
  garden: 'Jardín encantado',
  pixels: 'Píxeles mágicos',
  practice: 'Practicar tablas',
  balloons: 'Explota globos',
  memory: 'Parejas',
  'time-attack': 'Contrarreloj',
  hidden: 'Número escondido',
  race: 'Carrera con Numi',
  treasure: 'Cofre del tesoro',
  bingo: 'Bingo',
  'smart-review': 'Repaso inteligente',
  sequence: 'Salta de número',
  'true-false': '¿Verdad o mentira?',
  duel: 'Duelo a dos',
  daily: 'Reto diario',
}

export type Game = keyof typeof gameNames
export interface Attempt {
  at: number
  a: number
  b: number
  correct: boolean
  response?: string
}

export interface Session {
  seconds?: number
  id?: string
  game: Game
  table?: number | 'mix'
  attempts: Attempt[]
  finished: boolean
}

export function individual(game: Game) {
  return game !== 'duel' && game !== 'memory'
}

// Una partida comienza con la primera respuesta. Abrir un juego no cuenta.
export function addAttempt(history: Session[], mode: Pick<Session, 'game' | 'table' | 'id'>, attempt: Attempt, start: boolean) {
  const last = history[0]
  if (start || !last || last.finished || last.game !== mode.game) {
    return [{ ...mode, attempts: [attempt], finished: false }, ...history]
  }
  return [{ ...last, attempts: [...last.attempts, attempt] }, ...history.slice(1)]
}

export function midnight(date: Date, offset = 0) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset).getTime()
}

export const dailyGoal = 10

export function correctToday(history: Session[], now = new Date()) {
  const start = midnight(now)
  const end = midnight(now, 1)
  return history.reduce(
    (total, s) =>
      s.game === 'exam' || !individual(s.game) ? total : total + s.attempts.filter((a) => a.at >= start && a.at < end && a.correct).length,
    0,
  )
}

export function summarize(attempts: Attempt[]) {
  const total = attempts.length
  const correct = attempts.reduce((n, a) => n + Number(a.correct), 0)
  return { total, correct, accuracy: total ? Math.round((correct * 100) / total) : null }
}

// Compara las mismas operaciones y solo la primera respuesta de cada
// periodo, evitando que repetir la solución tras un fallo infle la mejora.
function firstByFact(attempts: Attempt[]) {
  const first = new Map<string, Attempt>()
  for (const attempt of attempts) {
    if (!playable(attempt)) continue
    const key = factKey(attempt.a, attempt.b)
    const seen = first.get(key)
    if (!seen || attempt.at < seen.at) first.set(key, attempt)
  }
  return first
}

export function compareLearning(current: Attempt[], previous: Attempt[]) {
  const before = firstByFact(previous)
  const now = firstByFact(current)
  let common = 0
  const gained: string[] = []
  const lost: string[] = []
  for (const [key, item] of now) {
    const prior = before.get(key)
    if (!prior) continue
    common++
    if (item.correct && !prior.correct) gained.push(key.replace('x', ' × '))
    if (!item.correct && prior.correct) lost.push(key.replace('x', ' × '))
  }
  return { common, gained, lost }
}

export function report(history: Session[], days: number, now = new Date()) {
  const start = midnight(now, 1 - days)
  const end = midnight(now, 1)
  const prior = midnight(now, 1 - days * 2)
  const previous: Attempt[] = []
  const attempts: Attempt[] = []
  const sessions: Session[] = []
  const dates = Array.from({ length: days }, (_, i) => midnight(now, 1 - days + i))
  const byDay = new Map(dates.map((date) => [date, [] as Attempt[]]))
  const byFact = new Map<string, Attempt[]>()

  for (const session of history) {
    if (session.game === 'exam') {
      const completed = session.attempts.at(-1)?.at ?? 0
      if (completed >= start && completed < end) sessions.push(session)
      continue
    }
    const solo = individual(session.game)
    const recent = session.attempts.filter((item) => {
      if (item.at < prior || item.at >= end) return false
      if (item.at < start) {
        if (solo) previous.push(item)
        return false
      }
      const day = midnight(new Date(item.at))
      if (solo) {
        byDay.get(day)?.push(item)
        attempts.push(item)
        const key = factKey(item.a, item.b)
        if (!byFact.has(key)) byFact.set(key, [])
        byFact.get(key)!.push(item)
      }
      return true
    })
    if (recent.length) sessions.push({ ...session, attempts: recent })
  }

  const daily = dates.map((date) => ({ date, ...summarize(byDay.get(date)!) }))
  const tables = TABLES.map((table) => {
    const items = attempts.filter((item) => playable(item) && (item.a === table || item.b === table))
    const coverage = new Set(items.map((item) => factKey(item.a, item.b))).size
    return { table, coverage, ...summarize(items) }
  })
  const weak = [...byFact.entries()]
    .map(([key, items]) => {
      const [a, b] = key.split('x').map(Number)
      return { a, b, ...summarize(items) }
    })
    .filter((f) => playable(f) && f.correct < f.total)
    .sort((a, b) => b.total - b.correct - (a.total - a.correct) || a.correct - b.correct)
    .slice(0, 5)
  return {
    ...summarize(attempts),
    previous: summarize(previous),
    firstAttempts: summarize([...firstByFact(attempts).values()]),
    learning: compareLearning(attempts, previous),
    activeDays: daily.filter((day) => day.total > 0).length,
    completed: sessions.filter((s) => s.finished).length,
    daily,
    sessions,
    tables,
    weak,
  }
}
