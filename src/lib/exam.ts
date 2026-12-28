import { summarize, type Attempt } from './activity'
import { shuffle } from './questions'
import { TABLES } from './tables'

export function examQuestions(selected: number[]) {
  return shuffle(TABLES.filter(a => selected.includes(a)).flatMap(a => TABLES.map(b => ({ a, b }))))
}

export function grade(attempts: Attempt[]) {
  const { correct, total } = summarize(attempts)
  const rows = TABLES.map(a => {
    const answers = attempts.filter(item => item.a === a)
    const perfect = TABLES.every(b => answers.some(item => item.b === b && item.correct))
    return { a, ...summarize(answers), perfect }
  }).filter(row => row.total)
  return { correct, total, mark: total ? Math.round(100 * correct / total) / 10 : 0, rows }
}
