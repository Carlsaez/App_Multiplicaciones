import { describe, expect, it } from 'vitest'
import {
  findBingoLines,
  generateBingoBoard,
  generateChoices,
  generateHiddenFactorQuestions,
  generateMemoryPairs,
  generateTablePracticeQuestions,
  generateTrueFalseRound,
  shouldAutoSubmitFactor,
  shuffle,
} from './questions'

describe('generateChoices', () => {
  it('always includes the correct answer', () => {
    for (let a = 1; a <= 10; a++) {
      for (let b = 1; b <= 10; b++) {
        expect(generateChoices(a, b)).toContain(a * b)
      }
    }
  })

  it('always returns exactly 4 distinct, positive values', () => {
    for (let a = 1; a <= 10; a++) {
      for (let b = 1; b <= 10; b++) {
        const choices = generateChoices(a, b)
        expect(choices).toHaveLength(4)
        expect(new Set(choices).size).toBe(4)
        for (const choice of choices) {
          expect(choice).toBeGreaterThan(0)
        }
      }
    }
  })
})

describe('generateTablePracticeQuestions', () => {
  it('covers every multiplier from 1 to 10 exactly once', () => {
    const questions = generateTablePracticeQuestions(7)
    const multipliers = questions.map((q) => q.b).sort((x, y) => x - y)
    expect(multipliers).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  })

  it('always fixes the table as one of the two factors and includes the answer among the choices', () => {
    const questions = generateTablePracticeQuestions(7)
    for (const q of questions) {
      expect(q.a).toBe(7)
      expect(q.choices).toContain(q.a * q.b)
      expect(new Set(q.display)).toEqual(new Set([q.a, q.b]))
    }
  })
})

describe('generateMemoryPairs', () => {
  it('never repeats a product within the same mixed board', () => {
    const pairs = generateMemoryPairs('mix', 10)
    const products = pairs.map((p) => p.product)
    expect(new Set(products).size).toBe(products.length)
    expect(pairs).toHaveLength(10)
  })

  it('returns exactly `count` pairs for a single table', () => {
    const pairs = generateMemoryPairs(6, 10)
    expect(pairs).toHaveLength(10)
    expect(pairs.every((p) => p.a === 6)).toBe(true)
    expect(new Set(pairs.map((p) => p.product)).size).toBe(10)
  })
})

describe('generateBingoBoard', () => {
  it('returns size*size cells with every product distinct, for every table', () => {
    for (let table = 1; table <= 10; table++) {
      const board = generateBingoBoard(table, 3)
      expect(board).toHaveLength(9)
      expect(new Set(board.map((c) => c.product)).size).toBe(9)
      expect(board.every((c) => c.a === table || c.b === table)).toBe(true)
    }
  })

  it('builds a 4x4 board with distinct products for the mixed pool', () => {
    const board = generateBingoBoard('mix', 4)
    expect(board).toHaveLength(16)
    expect(new Set(board.map((c) => c.product)).size).toBe(16)
  })
})

describe('findBingoLines', () => {
  it('finds no lines on an empty board', () => {
    expect(findBingoLines(new Array(9).fill(false), 3)).toEqual([])
  })

  it('finds a completed row, column and both diagonals on a 3x3 board', () => {
    // Marcamos la primera fila (0,1,2), la primera columna (0,3,6) y ambas
    // diagonales (0,4,8 y 2,4,6): con esas 7 casillas coinciden las 4 líneas,
    // sin completar además ninguna otra fila o columna.
    const marked = [true, true, true, true, true, false, true, false, true]
    const lines = findBingoLines(marked, 3)
    expect(lines).toContainEqual([0, 1, 2])
    expect(lines).toContainEqual([0, 3, 6])
    expect(lines).toContainEqual([0, 4, 8])
    expect(lines).toContainEqual([2, 4, 6])
    expect(lines).toHaveLength(4)
  })

  it('finds all 10 lines on a full 4x4 board', () => {
    const lines = findBingoLines(new Array(16).fill(true), 4)
    expect(lines).toHaveLength(10)
  })
})

describe('generateTrueFalseRound', () => {
  it('returns exactly half true and half false statements', () => {
    const round = generateTrueFalseRound([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 20)
    expect(round).toHaveLength(20)
    expect(round.filter((s) => s.isTrue)).toHaveLength(10)
    expect(round.filter((s) => !s.isTrue)).toHaveLength(10)
  })

  it('keeps `shown` consistent with `isTrue`', () => {
    const round = generateTrueFalseRound([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 20)
    for (const statement of round) {
      if (statement.isTrue) {
        expect(statement.shown).toBe(statement.a * statement.b)
      } else {
        expect(statement.shown).not.toBe(statement.a * statement.b)
        expect(statement.shown).toBeGreaterThan(0)
      }
    }
  })

  it('only uses the requested tables', () => {
    const round = generateTrueFalseRound([7], 10)
    expect(round.every((s) => s.a === 7)).toBe(true)
  })
})

describe('generateHiddenFactorQuestions', () => {
  it('returns `count` questions whose product matches a*b', () => {
    const questions = generateHiddenFactorQuestions(7, 10)
    expect(questions).toHaveLength(10)
    for (const q of questions) {
      expect(q.product).toBe(q.a * q.b)
      expect(['a', 'b']).toContain(q.hidden)
      expect([q.a, q.b]).toContain(7)
    }
  })
})

describe('shouldAutoSubmitFactor', () => {
  it('waits for a second digit only after a lone "1"', () => {
    expect(shouldAutoSubmitFactor('')).toBe(false)
    expect(shouldAutoSubmitFactor('1')).toBe(false)
  })

  it('auto-submits any other single digit', () => {
    for (const digit of ['0', '2', '3', '4', '5', '6', '7', '8', '9']) {
      expect(shouldAutoSubmitFactor(digit)).toBe(true)
    }
  })

  it('auto-submits as soon as there are two digits', () => {
    expect(shouldAutoSubmitFactor('10')).toBe(true)
    expect(shouldAutoSubmitFactor('11')).toBe(true)
  })
})

describe('shuffle', () => {
  it('keeps the same elements, only reordered', () => {
    const original = [1, 2, 3, 4, 5]
    const shuffled = shuffle(original)
    expect(shuffled).toHaveLength(original.length)
    expect([...shuffled].sort()).toEqual([...original].sort())
  })

  it('does not mutate the input array', () => {
    const original = [1, 2, 3, 4, 5]
    const copy = [...original]
    shuffle(original)
    expect(original).toEqual(copy)
  })
})
