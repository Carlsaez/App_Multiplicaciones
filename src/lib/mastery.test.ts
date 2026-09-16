import { describe, expect, it } from 'vitest'
import { factKey, getFactStats, getWeakestFacts, pickWeighted, recordAnswer, weightFor, type FactsMap } from './mastery'

describe('factKey', () => {
  it('normalizes commutative pairs to the same key', () => {
    expect(factKey(3, 4)).toBe(factKey(4, 3))
    expect(factKey(7, 7)).toBe('7x7')
  })
})

describe('recordAnswer', () => {
  it('accumulates correct and wrong counts under the normalized key', () => {
    let facts: FactsMap = {}
    facts = recordAnswer(facts, 3, 4, true, 1000)
    facts = recordAnswer(facts, 4, 3, false, 2000)
    expect(getFactStats(facts, 3, 4)).toEqual({ correct: 1, wrong: 1, lastSeen: 2000 })
  })

  it('does not mutate the previous facts map', () => {
    const facts: FactsMap = {}
    const next = recordAnswer(facts, 2, 2, true)
    expect(facts).toEqual({})
    expect(next).not.toBe(facts)
  })
})

describe('weightFor', () => {
  it('gives more weight to facts with more wrong answers', () => {
    const now = 10_000
    const shaky = { correct: 1, wrong: 4, lastSeen: now }
    const solid = { correct: 5, wrong: 0, lastSeen: now }
    expect(weightFor(shaky, now)).toBeGreaterThan(weightFor(solid, now))
  })

  it('gives never-seen facts a moderate, non-zero weight', () => {
    expect(weightFor(undefined, 10_000)).toBeGreaterThan(0)
  })

  it('gives more weight to facts not practiced recently', () => {
    const now = 10 * 24 * 60 * 60 * 1000
    const seenToday = { correct: 2, wrong: 1, lastSeen: now }
    const seenAWeekAgo = { correct: 2, wrong: 1, lastSeen: now - 7 * 24 * 60 * 60 * 1000 }
    expect(weightFor(seenAWeekAgo, now)).toBeGreaterThan(weightFor(seenToday, now))
  })
})

describe('pickWeighted', () => {
  it('returns the requested count without repeating items', () => {
    const items = [1, 2, 3, 4, 5]
    const weights = [1, 1, 1, 1, 1]
    const picked = pickWeighted(items, weights, 3)
    expect(picked).toHaveLength(3)
    expect(new Set(picked).size).toBe(3)
  })

  it('never returns more items than available', () => {
    expect(pickWeighted(['a', 'b'], [1, 1], 5)).toHaveLength(2)
  })
})

describe('getWeakestFacts', () => {
  it('only includes facts failed at least once, worst first', () => {
    const facts: FactsMap = {
      '2x3': { correct: 5, wrong: 0, lastSeen: 1 },
      '4x4': { correct: 1, wrong: 3, lastSeen: 1 },
      '5x6': { correct: 2, wrong: 1, lastSeen: 1 },
    }
    const weakest = getWeakestFacts(facts, 5)
    expect(weakest.map((f) => `${f.a}x${f.b}`)).toEqual(['4x4', '5x6'])
  })

  it('respects the requested count', () => {
    const facts: FactsMap = {
      '1x2': { correct: 0, wrong: 1, lastSeen: 1 },
      '1x3': { correct: 0, wrong: 2, lastSeen: 1 },
      '1x4': { correct: 0, wrong: 3, lastSeen: 1 },
    }
    expect(getWeakestFacts(facts, 2)).toHaveLength(2)
  })
})
