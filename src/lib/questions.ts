import { TABLES } from './tables'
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

/** Las 9 preguntas de una tabla (n×2 .. n×10), barajadas. */
export function generateTablePracticeQuestions(table: number, count = TABLES.length): Question[] {
  if (!TABLES.includes(table)) throw new RangeError('Tabla no disponible')
  const multipliers = shuffle(TABLES).slice(0, count)
  return multipliers.map((m) => makeQuestion(table, m))
}

/** Una pregunta al azar, limitada a las tablas indicadas (para el contrarreloj). */
export function generateRandomQuestion(tables: readonly number[]): Question {
  const allowed = tables.filter((n) => TABLES.includes(n))
  const pool = allowed.length ? allowed : TABLES
  const table = pool[Math.floor(Math.random() * pool.length)]
  const m = TABLES[Math.floor(Math.random() * TABLES.length)]
  return makeQuestion(table, m)
}

/** Sesión de repaso inteligente: prioriza las multiplicaciones con más fallos. */
export function generateSmartReviewQuestions(facts: FactsMap, count = 10): Question[] {
  const now = Date.now()
  const allFacts: Array<{ a: number; b: number }> = []
  for (const a of TABLES) {
    for (const b of TABLES) if (a <= b) allFacts.push({ a, b })
  }
  const weights = allFacts.map((f) => weightFor(getFactStats(facts, f.a, f.b), now))
  const picked = pickWeighted(allFacts, weights, count)
  return picked.map((f) => makeQuestion(f.a, f.b))
}

/** Todas las combinaciones a×b de una tabla, o de la mezcla de las 9 tablas. */
function factsPool(table: number | 'mix'): Array<{ a: number; b: number }> {
  if (table === 'mix') {
    const pool: Array<{ a: number; b: number }> = []
    for (const a of TABLES) {
      for (const b of TABLES) pool.push({ a, b })
    }
    return pool
  }
  if (!TABLES.includes(table)) throw new RangeError('Tabla no disponible')
  return TABLES.map((b) => ({ a: table, b }))
}

/**
 * `count` multiplicaciones de una tabla (o de la mezcla) con resultados todos
 * distintos entre sí. Común a Parejas y Bingo: en ambos juegos cada resultado
 * debe señalar una única multiplicación posible.
 */
export function pickDistinctProductFacts(table: number | 'mix', count: number): Array<{ a: number; b: number; product: number }> {
  const usedProducts = new Set<number>()
  const chosen: Array<{ a: number; b: number; product: number }> = []

  for (const fact of shuffle(factsPool(table))) {
    const product = fact.a * fact.b
    if (usedProducts.has(product)) continue
    usedProducts.add(product)
    chosen.push({ ...fact, product })
    if (chosen.length === count) break
  }

  return chosen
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
  return pickDistinctProductFacts(table, count).map((fact, i) => ({ id: `${fact.a}x${fact.b}-${i}`, ...fact }))
}

export type BingoSize = 3 | 4

export interface BingoCell {
  a: number
  b: number
  /** Orden en el que se muestran los dos factores al preguntar por esta celda. */
  display: [number, number]
  product: number
}

/**
 * Cartón de bingo. Una tabla sola solo tiene 9 productos distintos posibles
 * (n×2 .. n×10), así que con una tabla el cartón es 3×3 (9 celdas) y, con la
 * mezcla de las 9 tablas, 4×4 (16 celdas): siempre hay suficientes productos
 * distintos y el cartón es siempre completable.
 */
export function generateBingoBoard(table: number | 'mix', size: BingoSize): BingoCell[] {
  return pickDistinctProductFacts(table, size * size).map((fact) => {
    const display: [number, number] = Math.random() < 0.5 ? [fact.a, fact.b] : [fact.b, fact.a]
    return { ...fact, display }
  })
}

/**
 * Filas, columnas y diagonales completamente marcadas en un cartón
 * `size`×`size` (índices de celda en base 0, fila a fila).
 */
export function findBingoLines(marked: readonly boolean[], size: BingoSize): number[][] {
  const lines: number[][] = []

  for (let row = 0; row < size; row++) {
    const line = Array.from({ length: size }, (_, col) => row * size + col)
    if (line.every((i) => marked[i])) lines.push(line)
  }

  for (let col = 0; col < size; col++) {
    const line = Array.from({ length: size }, (_, row) => row * size + col)
    if (line.every((i) => marked[i])) lines.push(line)
  }

  const diagonal = Array.from({ length: size }, (_, i) => i * size + i)
  if (diagonal.every((i) => marked[i])) lines.push(diagonal)

  const antiDiagonal = Array.from({ length: size }, (_, i) => i * size + (size - 1 - i))
  if (antiDiagonal.every((i) => marked[i])) lines.push(antiDiagonal)

  return lines
}

export interface TrueFalseStatement {
  a: number
  b: number
  display: [number, number]
  /** Resultado que se muestra: el correcto si `isTrue`, un distractor si no. */
  shown: number
  isTrue: boolean
}

/**
 * Ronda de ¿Verdad o mentira?: `count` afirmaciones «a × b = shown», con
 * exactamente la mitad verdaderas. El resultado falso sale de los mismos
 * distractores plausibles que usan las opciones múltiples.
 */
export function generateTrueFalseRound(tables: readonly number[], count = 20): TrueFalseStatement[] {
  const allowed = tables.filter((n) => TABLES.includes(n))
  const pool = allowed.length ? allowed : TABLES
  const halfTrue = Math.floor(count / 2)

  const statements: TrueFalseStatement[] = Array.from({ length: count }, (_, i) => {
    const a = pool[Math.floor(Math.random() * pool.length)]
    const b = TABLES[Math.floor(Math.random() * TABLES.length)]
    const product = a * b
    const isTrue = i < halfTrue
    const display: [number, number] = Math.random() < 0.5 ? [a, b] : [b, a]

    let shown = product
    if (!isTrue) {
      const distractors = generateChoices(a, b).filter((choice) => choice !== product)
      shown = distractors[Math.floor(Math.random() * distractors.length)]
    }

    return { a, b, display, shown, isTrue }
  })

  return shuffle(statements)
}

export interface HiddenFactorQuestion {
  a: number
  b: number
  /** Qué factor se esconde y hay que adivinar. */
  hidden: 'a' | 'b'
  product: number
  /** Marca interna: esta pregunta ya se ha repetido una vez tras un fallo. */
  requeued?: boolean
}

/**
 * Preguntas para El número escondido: se ve el producto y uno de los dos
 * factores, hay que adivinar el que falta. Qué posición se esconde, y cuál de
 * los dos factores va a la izquierda, se decide al azar en cada pregunta para
 * no acostumbrarse a que la tabla elegida esté siempre en el mismo hueco.
 */
export function generateHiddenFactorQuestions(table: number | 'mix', count = 10): HiddenFactorQuestion[] {
  return shuffle(factsPool(table))
    .slice(0, count)
    .map((fact) => {
      const [a, b] = Math.random() < 0.5 ? [fact.a, fact.b] : [fact.b, fact.a]
      const hidden: 'a' | 'b' = Math.random() < 0.5 ? 'a' : 'b'
      return { a, b, hidden, product: a * b }
    })
}

/**
 * Si el niño ya no puede estar escribiendo un número válido más largo, se
 * envía la respuesta sin esperar a que pulse el botón de comprobar. El factor
 * está siempre entre 2 y 10, y "1" es el único dígito que podría ser el
 * principio de otra respuesta válida ("10"), así que con "1" hay que esperar
 * un segundo dígito o el botón ✓.
 */
export function shouldAutoSubmitFactor(raw: string): boolean {
  if (raw.length === 0) return false
  if (raw.length >= 2) return true
  return raw !== '1'
}

/**
 * Como `generateRandomQuestion`, pero evita repetir exactamente la misma
 * pregunta dos veces seguidas. Pensado para juegos como la Carrera o el Duelo,
 * donde las preguntas se encadenan sin una pausa de resultados intermedios.
 */
export function generateRandomQuestionAvoiding(tables: readonly number[], previous?: Question): Question {
  const next = generateRandomQuestion(tables)
  if (!previous || next.a !== previous.a || next.b !== previous.b) return next
  return generateRandomQuestion(tables)
}
