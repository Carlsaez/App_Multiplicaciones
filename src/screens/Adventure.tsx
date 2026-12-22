import { useState } from 'react'
import { Minus, Plus, Flower2 } from 'lucide-react'
import { Coach } from '../components/Coach'
import { Prize } from '../components/Collection'
import { ProgressBar } from '../components/ProgressBar'
import { adventureQuestions, prizeName, drawings, paints, colors, type AdventureKind } from '../lib/adventures'
import { TABLES } from '../lib/tables'
import { gameNames } from '../lib/activity'
import { playCorrect, playIfEnabled, playWrong } from '../lib/sound'
import { Results } from './Results'

interface Props {
  kind: AdventureKind
  table: number | 'mix'
  completed: number
  soundOn: boolean
  onRecordAnswer: (a: number, b: number, correct: boolean, response?: string) => void
  onExit: () => void
}

function Garden({
  target,
  submit,
  disabled,
}: {
  target: number
  submit: (rows: number, columns: number) => void
  disabled: boolean
}) {
  const [rows, setRows] = useState(2)
  const [columns, setColumns] = useState(2)
  return (
    <>
      <p>
        Planta <b>{target} flores</b> en un rectángulo. Ajusta las filas y las flores de cada fila.
      </p>
      <div className="lawn">
        <div className="flower-bed" style={{ gridTemplateColumns: `repeat(${columns},1fr)` }}>
          {Array.from({ length: rows * columns }, (_, i) => (
            <Flower2 key={i} size={19} color="#42502f" fill="#ffbf3c" />
          ))}
        </div>
      </div>
      <div className="garden-controls">
        {(
          [
            ['Filas', rows, setRows],
            ['Flores por fila', columns, setColumns],
          ] as const
        ).map(([label, n, change]) => (
          <div key={label}>
            <span>{label}</span>
            <div>
              <button disabled={disabled || n === 2} aria-label={'Quitar · ' + label} onClick={() => change(n - 1)}>
                <Minus size={18} />
              </button>
              <strong>{n}</strong>
              <button disabled={disabled || n === 10} aria-label={'Añadir · ' + label} onClick={() => change(n + 1)}>
                <Plus size={18} />
              </button>
            </div>
          </div>
        ))}
      </div>
      <button className="family-primary plant" disabled={disabled} onClick={() => submit(rows, columns)}>
        Plantar {rows} × {columns}
      </button>
    </>
  )
}

function Egg({ step, index }: { step: number; index: number }) {
  return (
    <div className="nest">
      <svg viewBox="0 0 300 210" role="img" aria-label="Huevo de dragón">
        <ellipse cx="150" cy="183" rx="96" ry="17" fill="#564c9f" opacity=".28" />
        <path d="M56 157Q150 184 244 157Q210 217 56 157" fill="#a96336" />
        <g key={step} className="egg">
          <path d="M150 14C96 14 29 175 150 179C271 175 204 14 150 14" stroke="#fff" strokeWidth="5" fill={colors[index]} />
          <g fill="#fff" opacity=".6">
            <ellipse cx="132" cy="57" rx="13" ry="20" transform="rotate(30 132 57)" />
            <circle cx="176" cy="89" r="13" />
            <circle cx="128" cy="135" r="11" />
            <circle cx="184" cy="144" r="7" />
          </g>
          <path
            d="M92 93L122 103L141 85L167 110L184 94L209 104"
            pathLength="5"
            strokeDasharray={step + ' 6'}
            stroke="#554087"
            strokeWidth="6"
            fill="none"
            strokeLinejoin="round"
          />
          {step >= 3 && <path d="M142 87l13-18 -9-16 14-32" stroke="#554087" strokeWidth="5" fill="none" />}
        </g>
        <path
          d="M56 155Q150 190 244 155M73 174Q150 201 227 174"
          fill="none"
          stroke="#e69844"
          strokeWidth="10"
          strokeLinecap="round"
        />
      </svg>
    </div>
  )
}

function Painting({ index, step }: { index: number; step: number }) {
  return (
    <div className="painting" aria-label="Dibujo misterioso">
      {drawings[index].rows
        .join('')
        .split('')
        .map((n, i) => (
          <i key={i} style={{ background: n === '0' ? '#fff' : Number(n) <= step ? paints[Number(n) - 1] : '#e8e4f9' }} />
        ))}
    </div>
  )
}

export function Adventure({ kind, table, completed, soundOn, onRecordAnswer, onExit }: Props) {
  const [index, setIndex] = useState(completed % 5)
  const [questions, setQuestions] = useState(() => adventureQuestions(kind, table))
  const [step, setStep] = useState(0)
  const [wrong, setWrong] = useState(0)
  const [mistake, setMistake] = useState<{ value: number; message?: string; x: number; y: number }>()
  const [win, setWin] = useState('')
  const current = questions[step]

  if (!current)
    return (
      <Results
        title={kind === 'dragons' ? `¡Ha nacido ${prizeName(kind, index)}!` : `¡Has conseguido «${prizeName(kind, index)}»!`}
        reward={<Prize kind={kind} index={index} />}
        celebrate
        correctCount={questions.length}
        totalCount={questions.length + wrong}
        scoreLabel={`5 misiones superadas · ${wrong} ${wrong === 1 ? 'pista' : 'pistas'}`}
        onExit={onExit}
        playAgainLabel="Otra aventura"
        onPlayAgain={() => {
          setIndex((index + 1) % 5)
          setStep(0)
          setWrong(0)
          setQuestions(adventureQuestions(kind, table))
        }}
      />
    )
  const { a, b, target, choices } = current
  const submit = (value: number, rows?: number, columns?: number) => {
    if (win || mistake) return
    const ok = value === target
    const pair = rows && columns
    // Si solo hace falta mover un control, respetamos el otro al dar la pista.
    const keepRows = rows && TABLES.includes(target / rows)
    const keepColumns = columns && TABLES.includes(target / columns)
    const x = rows && keepRows ? rows : columns && keepColumns ? target / columns : a
    const y = target / x
    onRecordAnswer(x, y, ok, pair ? `${rows} × ${columns}` : String(value))
    playIfEnabled(soundOn, ok ? playCorrect : playWrong)
    if (!ok) {
      setWrong((w) => w + 1)
      const message = pair
        ? `${rows} filas de ${columns} dan ${value}. Para plantar ${target}, prueba con ${x} filas de ${y}.`
        : kind === 'dragons'
          ? `Con ${value} bayas no puedes hacer grupos completos de ${a}. Prueba con ${b} grupos de ${a}.`
          : undefined
      setMistake({ value, message, x, y })
      return
    }
    setWin(`¡Bien! ${x} × ${y} = ${target}`)
    setTimeout(() => {
      setWin('')
      setStep((s) => s + 1)
    }, 1000)
  }
  return (
    <div className={'screen adventure ' + kind}>
      <button className="icon-button back-button" onClick={onExit} aria-label="Salir">
        ←
      </button>
      <h1 className="screen-title">{gameNames[kind]}</h1>
      <ProgressBar value={(step + Number(!!win)) / questions.length} label={`Misión ${step + 1} de 5`} />
      {kind === 'garden' ? (
        <Garden key={step} target={target} disabled={!!win} submit={(r, c) => submit(r * c, r, c)} />
      ) : kind === 'dragons' ? (
        <>
          <p>
            ¡Abre el huevo! Toca la baya con un número de la <b>tabla del {a}</b>.
          </p>
          <Egg index={index} step={step + Number(!!win)} />
          <div className="berries" key={step}>
            {choices.map((n) => (
              <button key={n} disabled={!!win} onClick={() => submit(n)}>
                {n}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <p>Elige el bote que da el resultado y descubre el dibujo.</p>
          <Painting index={index} step={step + Number(!!win)} />
          <h2>
            {a} × {b}
          </h2>
          <div className="paint-pots" key={step}>
            {choices.map((n) => (
              <button key={n} style={{ borderColor: paints[step] }} disabled={!!win} onClick={() => submit(n)}>
                {n}
              </button>
            ))}
          </div>
        </>
      )}
      <strong role="status">{win}</strong>
      {mistake && (
        <Coach
          a={kind === 'dragons' ? b : mistake.x}
          b={kind === 'dragons' ? a : mistake.y}
          choice={mistake.value}
          message={mistake.message}
          next="Volver a intentarlo"
          onDone={() => setMistake(undefined)}
        />
      )}
    </div>
  )
}
