import { describe, expect, it } from 'vitest'
import { adventureQuestions, drawings, prizeName } from './adventures'
import { breakdown, explainChoice } from './coach'
import { getWeakestFacts, recordAnswer } from './mastery'
import { generateRandomQuestion, generateSmartReviewQuestions, generateTrueFalseRound } from './questions'
import { eligibleTables } from './scoring'
import { FACT_COUNT, playable, TABLES, totalStars } from './tables'

describe('adventures', () => {
  for (const kind of ['dragons', 'garden', 'pixels'] as const) {
    it(`${kind} offers five different rewards and five solvable missions`, () => {
      expect(new Set(TABLES.slice(0, 5).map((_, i) => prizeName(kind, i))).size).toBe(5)
      expect(() => adventureQuestions(kind, 1)).toThrow(RangeError)
      for (const table of [...TABLES, 'mix' as const]) {
        const questions = adventureQuestions(kind, table)
        expect(questions).toHaveLength(5)
        expect(new Set(questions.map((q) => q.target)).size).toBe(5)
        for (const q of questions) {
          expect(playable(q)).toBe(true)
          if (table !== 'mix') expect(q.a).toBe(table)
          expect(q.target).toBe(q.a * q.b)
          expect(q.choices).toContain(q.target)
          expect(new Set(q.choices).size).toBe(kind === 'dragons' ? 3 : 4)
          if (kind === 'dragons') expect(q.choices.filter((n) => n % q.a === 0)).toEqual([q.target])
        }
      }
    })
  }
  it('reveals some pixels after every correct answer', () => {
    for (const { rows } of drawings) {
      expect(rows).toHaveLength(9)
      expect(rows.every((row) => row.length === 9)).toBe(true)
      expect(new Set(rows.join(''))).toEqual(new Set('012345'))
    }
  })
})

describe('step-by-step hints', () => {
  it('counts all the dots in two non-empty blocks of at most five rows', () => {
    for (const a of TABLES)
      for (const b of TABLES) {
        const { first, second, left, right } = breakdown(a, b)
        expect(first + second).toBe(a)
        expect(Math.min(first, second)).toBeGreaterThan(0)
        expect(Math.max(first, second)).toBeLessThanOrEqual(5)
        expect(left + right).toBe(a * b)
      }
  })
  it('recognises addition, a missing group, an extra group and unrelated choices', () => {
    expect(explainChoice(4, 7, 11)).toContain('4 + 7')
    expect(explainChoice(7, 7, 42)).toContain('Añade 7')
    expect(explainChoice(7, 3, 28)).toContain('Quita 7')
    expect(explainChoice(10, 10, 99)).toContain('menor')
  })
})

it('keeps retired tables out of review, mixed rounds and rewards even with legacy progress', () => {
  expect(TABLES).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10])
  expect(FACT_COUNT).toBe(45)
  const facts = recordAnswer({}, 7, 1, false)
  expect(getWeakestFacts(facts)).toEqual([])
  expect(eligibleTables({ 1: 3 })).toEqual(TABLES)
  expect(eligibleTables({ 1: 3, 2: 2 })).toEqual([2])
  expect(totalStars({ 1: 3, 2: 2 })).toBe(2)
  const review = generateSmartReviewQuestions(facts, 100)
  expect(review).toHaveLength(45)
  expect([...review, ...generateTrueFalseRound([1]), generateRandomQuestion([1])].every(playable)).toBe(true)
})
