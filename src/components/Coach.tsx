import { useEffect, useRef, useState } from 'react'
import { breakdown, explainChoice } from '../lib/coach'
import { TABLES } from '../lib/tables'
import { generateChoices, shuffle } from '../lib/questions'

interface CoachProps {
  a: number
  b: number
  choice?: number
  findRows?: boolean
  message?: string
  onDone: () => void
  next?: string
}

export function Coach({ a, b, choice, findRows = false, message, onDone, next = 'Continuar' }: CoachProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const answer = findRows ? a : a * b
  const [options] = useState(() => {
    const pool = findRows ? shuffle(TABLES) : generateChoices(a, b)
    return shuffle([answer, ...pool.filter((n) => n !== answer && n !== choice).slice(0, 2)])
  })
  const [result, setResult] = useState<'solved' | 'help' | null>(null)
  const { first, second, left, right, label } = breakdown(a, b)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  const x = findRows ? first : left
  const y = findRows ? second : right
  const tens = x - (x % 10) + y - (y % 10)
  const units = (x % 10) + (y % 10)
  return (
    <dialog
      ref={ref}
      className="coach"
      aria-labelledby="coach-title"
      onCancel={(e) => {
        e.preventDefault()
        onDone()
      }}
    >
      <div className="coach-head">
        <img src="/art/numi.svg" alt="" />
        <h2 id="coach-title">Vamos paso a paso</h2>
      </div>
      <p>{message ?? explainChoice(a, b, choice)}</p>
      <div className="coach-math">
        {findRows && !result ? '?' : a} × {b} = {findRows || result ? a * b : '?'}
      </div>
      <div className="blocks">
        {[first, second].map((rows, i) => (
          <div className="block" key={i}>
            <div className="dots" aria-hidden style={{ gridTemplateColumns: `repeat(${b},1fr)` }}>
              {Array.from({ length: rows * b }, (_, i) => (
                <i key={i} />
              ))}
            </div>
            <span>
              {rows === 1 ? '1 fila' : rows + ' filas'} de {b} <b>{rows * b}</b>
            </span>
          </div>
        ))}
      </div>
      <p>{findRows ? '¿Cuántas filas hay entre los dos colores?' : label}</p>
      <div className="coach-math">
        <span>{x}</span> + <span>{y}</span> = {result ? answer : '?'}
      </div>
      {!result ? (
        <>
          <div className="coach-options">
            {options.map((value) => (
              <button key={value} onClick={() => setResult(value === answer ? 'solved' : 'help')}>
                {value}
              </button>
            ))}
          </div>
          <button className="coach-reveal" onClick={() => setResult('help')}>
            Ver cómo se suma
          </button>
        </>
      ) : (
        <div role="status">
          <p>
            {result === 'solved'
              ? '¡Lo has conseguido!'
              : tens && units
                ? `Junta las decenas y luego las unidades. ${tens} + ${units} = ${answer}.`
                : `Empieza en ${x} y avanza ${y}. ¡Llegas a ${answer}!`}
          </p>
          <button className="family-primary" onClick={onDone}>
            {next}
          </button>
        </div>
      )}
    </dialog>
  )
}
