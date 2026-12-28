import { useState } from 'react'
import type { Attempt, Session } from '../lib/activity'
import { examQuestions, grade } from '../lib/exam'
import { TABLES } from '../lib/tables'
import '../styles/exam.css'

export function ExamScore({ session }: { session: Session }) {
  const { correct, total, mark, rows } = grade(session.attempts)
  const review = rows.filter(row => !row.perfect).map(row => row.a)
  return <div className="exam-score">
    <h2>Nota {mark.toLocaleString('es-ES')}/10</h2>
    <p>{correct} de {total} aciertos · {session.seconds} s</p>
    {rows.map(row => <p key={row.a}>Tabla del {row.a} · {row.correct}/{row.total} {row.perfect ? '⭐ ¡Perfecta!' : ''}</p>)}
    <strong>{review.length ? 'Para reforzar · ' + review.join(', ') : '¡Te sabes todas las tablas que elegiste!'}</strong>
  </div>
}

export function Exam({ onExit, onFinish }: { onExit: () => void; onFinish: (session: Session) => void }) {
  const [selected, select] = useState<number[]>([])
  const [questions, setQuestions] = useState<ReturnType<typeof examQuestions>>([])
  const [started, start] = useState(0)
  const [answers, save] = useState<Attempt[]>([])
  const [value, setValue] = useState('')
  const [result, finish] = useState<Session>()
  const current = questions[answers.length]
  const last = answers.length + 1 === questions.length

  function submit() {
    if (!current || !value) return
    const at = Date.now()
    const attempts = [...answers, { ...current, response: value, correct: Number(value) === current.a * current.b, at }]
    save(attempts)
    setValue('')
    if (last) {
      const session: Session = {
        game: 'exam', finished: true, attempts, id: globalThis.crypto?.randomUUID?.(),
        table: selected.length === 1 ? selected[0] : 'mix',
        seconds: Math.max(0, Math.round((at - started) / 1000)),
      }
      finish(session)
      onFinish(session)
      window.scrollTo(0, 0)
    }
  }

  return <main className="exam">
    <button className="link" onClick={() => {
      if (!current || window.confirm('¿Salir sin guardar este examen?')) onExit()
    }}>← Inicio</button>
    {result ? <>
      <h1>¡Examen terminado!</h1>
      <ExamScore session={result} />
      {answers.some(item => !item.correct) && <h2>Repasamos los fallos</h2>}
      {answers.filter(item => !item.correct).map(({ a, b, response }) =>
        <p key={a + '-' + b}><strong>{a} × {b} = {a*b}</strong> · Escribiste {response}</p>)}
      <button className="big-button big-button--primary" onClick={() => {
        finish(undefined)
        save([])
        setQuestions([])
        window.scrollTo(0, 0)
      }}>Otro examen</button>
    </> : current ? <form onSubmit={event => {
      event.preventDefault()
      submit()
      event.currentTarget.querySelector('input')?.focus()
    }}>
      <p>Examen · Pregunta {answers.length + 1} de {questions.length}</p>
      <progress value={answers.length} max={questions.length} />
      <h1 aria-live="polite">{current.a} × {current.b} =</h1>
      <input autoFocus aria-label="Tu respuesta" inputMode="numeric" autoComplete="off" maxLength={3}
        value={value} onChange={event => setValue(event.target.value.replace(/\D/g, ''))} />
      <button disabled={!value} className="big-button big-button--primary">{last ? 'Ver resultado' : 'Siguiente'}</button>
    </form> : <>
      <h1>Exámenes</h1>
      <p>Elige una o varias tablas. Sin límite de tiempo. Verás las soluciones al final.</p>
      <div className="exam-grid">
        {TABLES.map(a => <button key={a} aria-pressed={selected.includes(a)}
          onClick={() => select(selected.includes(a) ? selected.filter(n => n !== a) : [...selected, a])}>{a}</button>)}
      </div>
      <button className="link" onClick={() => select(selected.length === TABLES.length ? [] : TABLES)}>
        {selected.length === TABLES.length ? 'Quitar todas' : 'Elegir todas'}
      </button>
      <p>{selected.length * TABLES.length} preguntas</p>
      <button className="big-button big-button--primary" disabled={!selected.length} onClick={() => {
        setQuestions(examQuestions(selected))
        start(Date.now())
        window.scrollTo(0, 0)
      }}>Empezar examen</button>
    </>}
  </main>
}
