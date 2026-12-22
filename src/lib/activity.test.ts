import { afterEach, describe, expect, it, vi } from 'vitest'
import { addAttempt, correctToday, compareLearning, midnight, report, type Attempt, type Session } from './activity'
import { clearProgress, loadProgress, saveProgress } from './storage'

const now = new Date(2026, 2, 30, 11)
const today = midnight(now)
const item = (at = today, correct = true, a = 3, b = 4): Attempt => ({ at, a, b, correct })
const practice: Session = { game: 'practice', attempts: [item()], finished: true }

describe('activity', () => {
  it('distinguishes no data from zero correct answers', () => {
    expect(report([], 7, now)).toMatchObject({ activeDays: 0, accuracy: null, total: 0, completed: 0 })
    expect(report([{ ...practice, attempts: [item(today, false)] }], 1, now).accuracy).toBe(0)
  })

  it('persists partial rounds separately from a replay and never mutates the previous history', () => {
    const mode = { game: 'practice', table: 3 } as const
    const history = addAttempt([], mode, item(), true)
    const continued = addAttempt(history, mode, item(today + 100), false)
    const replay = addAttempt(continued, mode, item(today + 200), true)
    expect(history[0].attempts).toHaveLength(1)
    expect(replay.map((s) => s.attempts.length)).toEqual([1, 2])
    expect(report(replay, 7, now)).toMatchObject({ activeDays: 1, total: 3, completed: 0 })
  })

  it('excludes memory and duel from individual scores but counts the games', () => {
    const data = report(
      [
        { ...practice, game: 'memory' },
        { ...practice, game: 'duel', finished: false },
      ],
      7,
      now,
    )
    expect(data).toMatchObject({ activeDays: 0, total: 0, accuracy: null, completed: 1 })
    expect(data.sessions).toHaveLength(2)
  })

  it('carries daily progress between individual games, excluding failures and earlier days', () => {
    expect(
      correctToday(
        [
          practice,
          { ...practice, game: 'duel' },
          {
            ...practice,
            game: 'daily',
            attempts: [item(today - 1), item(today, false), item(today + 500)],
          },
        ],
        now,
      ),
    ).toBe(2)
  })

  it('uses local calendar boundaries, including a round across midnight', () => {
    const attempts = [
      item(midnight(now, -14)),
      item(midnight(now, -13), false),
      item(midnight(now, -6)),
      item(today - 1),
      item(today, false),
      item(midnight(now, 1)),
    ]
    const data = report([{ ...practice, attempts }], 7, now)
    expect(data).toMatchObject({ total: 3, activeDays: 3, accuracy: 67, previous: { total: 1, accuracy: 0 } })
    expect(data.daily.map((d) => d.total)).toEqual([1, 0, 0, 0, 0, 1, 1])
    expect(report([{ ...practice, attempts }], 1, now)).toMatchObject({ total: 1, previous: { total: 1 } })
  })

  it('counts attempts once overall and shows coverage for both factors, including squares', () => {
    const attempts = [item(), item(today, false, 4, 3), item(today, false, 3, 3)]
    const data = report([{ ...practice, attempts }], 30, now)
    expect(data.tables[1]).toMatchObject({ total: 3, coverage: 2, accuracy: 33 })
    expect(data.tables[2]).toMatchObject({ total: 2, coverage: 1, accuracy: 50 })
    expect(data.total).toBe(3)
    expect(data.weak[0]).toMatchObject({ a: 3, b: 3 })
  })

  it('compares only first attempts on matched facts regardless of order, retries or new material', () => {
    const comparison = compareLearning(
      [item(10, true, 4, 3), item(7, false, 7, 9), item(5, true, 2, 2), item(11, true, 7, 9)],
      [item(4, true), item(3, false), item(1, true, 9, 7)],
    )
    expect(comparison).toEqual({ common: 2, gained: ['3 × 4'], lost: ['7 × 9'] })
  })
})

describe('progress storage', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('preserves old records without inventing dated history, saves and resets', () => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key),
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    })
    store.set('tablas-magicas:progress:v1', JSON.stringify({ version: 1, childName: 'Luz', tableStars: { 3: 2 } }))
    const prev = loadProgress()
    expect(prev).toMatchObject({ history: [], childName: 'Luz', tableStars: { 3: 2 } })
    expect(saveProgress({ ...prev, history: [practice] })).toBe(true)
    expect(loadProgress().history).toEqual([practice])
    clearProgress()
    expect(loadProgress().history).toEqual([])
  })

  it('signals a failed write', () => {
    vi.stubGlobal('localStorage', {
      setItem() {
        throw new Error('quota')
      },
    })
    expect(saveProgress(loadProgress())).toBe(false)
  })
})

it('retains historic attempts while excluding retired facts and retries from first-attempt results', () => {
  const attempts = [item(today, false, 1, 7), item(today + 1, false, 7, 8), item(today + 2, true, 8, 7)]
  const data = report([{ ...practice, game: 'pixels', attempts }], 7, now)
  expect(data.total).toBe(3)
  expect(data.firstAttempts).toEqual({ correct: 0, total: 1, accuracy: 0 })
  expect(data.tables).toHaveLength(9)
  expect(data.tables.find((t) => t.table === 7)?.total).toBe(2)
  expect(data.weak).toHaveLength(1)
})
