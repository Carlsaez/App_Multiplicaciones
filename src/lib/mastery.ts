import { playable } from './tables.js'
/**
 * Modelo de dominio por multiplicación (2-10 × 2-10).
 *
 * Cada multiplicación se guarda con una clave normalizada (el número menor
 * primero) porque 3×4 y 4×3 son el mismo hecho a efectos de aprendizaje:
 * acertar una ayuda a la otra.
 */

export interface FactStats {
  correct: number
  wrong: number
  lastSeen: number
}

export type FactsMap = Record<string, FactStats>

export function factKey(a: number, b: number): string {
  const lo = Math.min(a, b)
  const hi = Math.max(a, b)
  return `${lo}x${hi}`
}

export function getFactStats(facts: FactsMap, a: number, b: number): FactStats | undefined {
  return facts[factKey(a, b)]
}

export function recordAnswer(facts: FactsMap, a: number, b: number, correct: boolean, now = Date.now()): FactsMap {
  const key = factKey(a, b)
  const prev = facts[key] ?? { correct: 0, wrong: 0, lastSeen: 0 }
  const next: FactStats = {
    correct: prev.correct + (correct ? 1 : 0),
    wrong: prev.wrong + (correct ? 0 : 1),
    lastSeen: now,
  }
  return { ...facts, [key]: next }
}

/**
 * Peso de aparición para el repaso inteligente: cuanto más se falla y más
 * tiempo lleva sin repasarse, más probable es que salga. Las multiplicaciones
 * nunca vistas tienen un peso medio para que también aparezcan de vez en cuando.
 */
export function weightFor(stats: FactStats | undefined, now: number): number {
  if (!stats || stats.correct + stats.wrong === 0) return 3

  const total = stats.correct + stats.wrong
  const errorRate = stats.wrong / total
  const daysSinceSeen = (now - stats.lastSeen) / (1000 * 60 * 60 * 24)
  const recencyBoost = Math.min(Math.max(daysSinceSeen, 0), 7) / 7

  return 1 + errorRate * 10 + recencyBoost * 2 + stats.wrong * 1.5
}

/**
 * Elige `count` elementos sin repetir, con probabilidad proporcional a su peso.
 */
export function pickWeighted<T>(items: readonly T[], weights: readonly number[], count: number): T[] {
  const pool = items.map((item, i) => ({ item, weight: Math.max(weights[i] ?? 0, 0.0001) }))
  const result: T[] = []
  const n = Math.min(count, pool.length)

  for (let i = 0; i < n; i++) {
    const total = pool.reduce((sum, p) => sum + p.weight, 0)
    let r = Math.random() * total
    let idx = 0
    for (; idx < pool.length - 1; idx++) {
      r -= pool[idx].weight
      if (r <= 0) break
    }
    result.push(pool[idx].item)
    pool.splice(idx, 1)
  }

  return result
}

export interface WeakFact {
  a: number
  b: number
  wrong: number
  correct: number
}

/**
 * Las multiplicaciones que más cuestan, para mostrarlas antes del repaso.
 * Solo incluye las que se han fallado al menos una vez.
 */
export function getWeakestFacts(facts: FactsMap, count = 5): WeakFact[] {
  return Object.entries(facts)
    .map(([key, stats]) => {
      const [a, b] = key.split('x').map(Number)
      return { a, b, wrong: stats.wrong, correct: stats.correct }
    })
    .filter((f) => f.wrong > 0 && playable(f))
    .sort((x, y) => y.wrong - y.correct * 0.5 - (x.wrong - x.correct * 0.5))
    .slice(0, count)
}
