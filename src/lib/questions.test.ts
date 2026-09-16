import { describe, expect, it } from 'vitest'
import { generateChoices, generateMemoryPairs, generateTablePracticeQuestions, shuffle } from './questions'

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
