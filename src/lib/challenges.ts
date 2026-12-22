import { generateChoices, shuffle } from './questions'

export type ChallengeKind = 'balloons' | 'treasure' | 'sequence'
export type Challenge = {
  a: number
  b: number
  choices: number[]
  answer: number
  series?: number[]
}

// En el cofre hay que averiguar qué multiplicación abre el candado.
// Solo una llave puede producir el número indicado.
function keysFor(b: number) {
  const others = Array.from({ length: 10 }, (_, i) => i + 1).filter((n) => n !== b)
  return shuffle([b, ...shuffle(others).slice(0, 3)])
}

export function challenges(kind: ChallengeKind, table: number | 'mix'): Challenge[] {
  const factors = Array.from({ length: 10 }, (_, i) => i + 1)
  const tables = shuffle(factors)
  return shuffle(factors).map((b, index) => {
    const a = table === 'mix' ? tables[index] : table
    if (kind === 'treasure') return { a, b, answer: b, choices: keysFor(b) }
    const start = Math.max(1, Math.min(7, b - 1 - Math.floor(Math.random() * 2)))
    return {
      a,
      b,
      answer: a * b,
      choices: generateChoices(a, b),
      series: kind === 'sequence' ? Array.from({ length: 4 }, (_, i) => start + i) : undefined,
    }
  })
}
