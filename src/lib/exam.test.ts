import { expect, it } from 'vitest'
import { correctToday, report, type Session } from './activity'
import { examQuestions, grade } from './exam'
import { TABLES } from './tables'

it('covers every ordered pair once, including 10 × 10', () => {
  for (const tables of [[2], [4, 8], TABLES]) {
    const questions = examQuestions(tables)
    expect(questions).toHaveLength(tables.length * 9)
    for (const a of tables)
      expect(new Set(questions.filter(q => q.a === a).map(q => q.b))).toEqual(new Set(TABLES))
  }
})

it('grades each table independently and keeps practice totals unchanged', () => {
  const attempts = examQuestions([3, 5]).map(q => ({ ...q, at: Date.now(), correct: q.a !== 3 || q.b !== 7 }))
  expect(grade(attempts)).toMatchObject({ mark: 9.4, rows: [{ perfect: false }, { perfect: true }] })
  expect(grade(attempts.slice(0, 1)).rows[0].perfect).toBe(false)
  const history: Session[] = [{ game: 'exam', finished: true, attempts }]
  expect(correctToday(history)).toBe(0)
  expect(report(history, 7)).toMatchObject({ total: 0, sessions: history })
})
