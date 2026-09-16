import { getFactStats, pickWeighted, weightFor, type FactsMap } from './mastery'

export interface Question {
  a: number
  b: number
  /** Orden en el que se muestran los dos números, para no memorizar la posición. */
  display: [number, number]
  choices: number[]
  /** Marca interna: esta pregunta ya se ha repetido una vez tras un fallo. */
  requeued?: boolean
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/**
 * Genera 4 opciones de respuesta: la correcta y 3 distractores plausibles
 * (errores típicos de una tabla vecina, de sumar/restar el propio factor,
 * o de un descuido de ±1). Siempre devuelve exactamente 4 valores distintos
 * y positivos.
 */
export function generateChoices(a: number, b: number): number[] {
  const correct = a * b
  const choices = new Set<number>([correct])

  const raw = [
    correct + a,
    correct - a,
    correct + b,
    correct - b,
    (a + 1) * b,
    (a - 1) * b,
    a * (b + 1),
    a * (b - 1),
    correct + 1,
    correct - 1,
    correct + 2,
    correct - 2,
  ]

  for (const n of shuffle(raw)) {
    if (choices.size === 4) break
    if (n > 0 && !choices.has(n)) choices.add(n)
  }

  let offset = 3
  while (choices.size < 4) {
    const up = correct + offset
    if (!choices.has(up)) choices.add(up)
    if (choices.size < 4) {
      const down = correct - offset
      if (down > 0 && !choices.has(down)) choices.add(down)
    }
    offset++
  }

  return shuffle([...choices])
}

function makeQuestion(a: number, b: number): Question {
  const display: [number, number] = Math.random() < 0.5 ? [a, b] : [b, a]
  return { a, b, display, choices: generateChoices(a, b) }
}

/** Las 10 preguntas de una tabla (n×1 .. n×10), barajadas. */
export function generateTablePracticeQuestions(table: number, count = 10): Question[] {
  const multipliers = shuffle(Array.from({ length: 10 }, (_, i) => i + 1)).slice(0, count)
  return multipliers.map((m) => makeQuestion(table, m))
}

/** Una pregunta al azar, limitada a las tablas indicadas (para el contrarreloj). */
export function generateRandomQuestion(tables: readonly number[]): Question {
  const pool = tables.length > 0 ? tables : Array.from({ length: 10 }, (_, i) => i + 1)
  const table = pool[Math.floor(Math.random() * pool.length)]
  const m = Math.floor(Math.random() * 10) + 1
  return makeQuestion(table, m)
}

/** Sesión de repaso inteligente: prioriza las multiplicaciones con más fallos. */
export function generateSmartReviewQuestions(facts: FactsMap, count = 10): Question[] {
  const now = Date.now()
  const allFacts: Array<{ a: number; b: number }> = []
  for (let a = 1; a <= 10; a++) {
    for (let b = 1; b <= 10; b++) allFacts.push({ a, b })
  }
  const weights = allFacts.map((f) => weightFor(getFactStats(facts, f.a, f.b), now))
  const picked = pickWeighted(allFacts, weights, count)
  return picked.map((f) => makeQuestion(f.a, f.b))
}

export interface MemoryPair {
  id: string
  a: number
  b: number
  product: number
}

/**
 * Parejas para el juego de memoria: `count` multiplicaciones con resultados
 * todos distintos entre sí, para que cada carta tenga una única pareja posible.
 */
export function generateMemoryPairs(table: number | 'mix', count: number): MemoryPair[] {
  let pool: Array<{ a: number; b: number }>
  if (table === 'mix') {
    pool = []
    for (let a = 1; a <= 10; a++) {
      for (let b = 1; b <= 10; b++) pool.push({ a, b })
    }
  } else {
    pool = Array.from({ length: 10 }, (_, i) => ({ a: table, b: i + 1 }))
  }

  const usedProducts = new Set<number>()
  const chosen: Array<{ a: number; b: number; product: number }> = []

  for (const fact of shuffle(pool)) {
    const product = fact.a * fact.b
    if (usedProducts.has(product)) continue
    usedProducts.add(product)
    chosen.push({ ...fact, product })
    if (chosen.length === count) break
  }

  return chosen.map((fact, i) => ({ id: `${fact.a}x${fact.b}-${i}`, ...fact }))
}
