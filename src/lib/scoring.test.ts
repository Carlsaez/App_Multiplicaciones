import { describe, expect, it } from 'vitest'
import { eligibleTables, starsForRatio, starsForWrongCount } from './scoring'

describe('starsForWrongCount', () => {
  it('gives 3 stars with no mistakes', () => {
    expect(starsForWrongCount(0)).toBe(3)
  })

  it('gives 2 stars for 1 or 2 mistakes', () => {
    expect(starsForWrongCount(1)).toBe(2)
    expect(starsForWrongCount(2)).toBe(2)
  })

  it('gives 1 star for 3 or more mistakes', () => {
    expect(starsForWrongCount(3)).toBe(1)
    expect(starsForWrongCount(10)).toBe(1)
  })
})

describe('starsForRatio', () => {
  it('gives 3 stars at 90% or more', () => {
    expect(starsForRatio(18, 20)).toBe(3)
    expect(starsForRatio(9, 10)).toBe(3)
  })

  it('gives 2 stars between 70% and 90%', () => {
    expect(starsForRatio(14, 20)).toBe(2)
  })

  it('gives 1 star below 70%', () => {
    expect(starsForRatio(10, 20)).toBe(1)
  })

  it('does not divide by zero when nothing was answered', () => {
    expect(starsForRatio(0, 0)).toBe(1)
  })
})

describe('eligibleTables', () => {
  it('returns only the tables with at least one star', () => {
    expect(eligibleTables({ 3: 1, 5: 2, 7: 0 })).toEqual([3, 5])
  })

  it('falls back to every table when none has stars yet', () => {
    expect(eligibleTables({ 1: 3 })).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10])
  })
})
