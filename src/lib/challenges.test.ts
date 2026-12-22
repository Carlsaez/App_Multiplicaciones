import { describe, expect, it } from 'vitest'
import { challenges } from './challenges'

describe('challenges', () => {
  for (const kind of ['balloons', 'treasure', 'sequence'] as const) {
    it(`${kind} has ten playable questions with a unique solution for each table`, () => {
      for (let table = 1; table <= 10; table++) {
        const questions = challenges(kind, table)
        expect(new Set(questions.map((q) => q.b)).size).toBe(10)
        for (const { a, b, answer, choices, series } of questions) {
          expect(a).toBe(table)
          expect(choices).toHaveLength(4)
          expect(new Set(choices).size).toBe(4)
          expect(choices).toContain(answer)
          expect(kind === 'treasure' ? a * answer : answer).toBe(a * b)
          if (kind === 'sequence') {
            expect(series).toContain(b)
            expect(series![0]).toBeGreaterThanOrEqual(1)
            expect(series![3]).toBeLessThanOrEqual(10)
            expect(series![3] - series![0]).toBe(3)
          }
        }
      }
    })
    it(`${kind} includes every table in mixed rounds`, () => {
      expect(new Set(challenges(kind, 'mix').map((q) => q.a)).size).toBe(10)
    })
  }
})
