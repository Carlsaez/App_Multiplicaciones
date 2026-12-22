import { Coach } from '../components/Coach'
import { useEffect, useState } from 'react'
import { KeyRound } from 'lucide-react'
import { ProgressBar } from '../components/ProgressBar'
import { Results } from './Results'
import { challenges, type ChallengeKind } from '../lib/challenges'
import { gameNames } from '../lib/activity'
import { starsForWrongCount } from '../lib/scoring'
import { playCorrect, playIfEnabled, playWrong } from '../lib/sound'

interface Props {
  kind: ChallengeKind
  table: number | 'mix'
  soundOn: boolean
  onRecordAnswer: (a: number, b: number, correct: boolean, response?: string) => void
  onExit: () => void
}

export function Challenge({ kind, table, soundOn, onRecordAnswer, onExit }: Props) {
  const [questions, setQuestions] = useState(() => challenges(kind, table))
  const [index, setIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [choice, setChoice] = useState<number | null>(null)
  const question = questions[index]

  useEffect(() => {
    if (choice === null || choice !== question.answer) return
    const timer = setTimeout(() => {
      setChoice(null)
      setIndex((n) => n + 1)
    }, 900)
    return () => clearTimeout(timer)
  }, [choice, question])

  if (!question) {
    return (
      <Results
        title="¡Reto completado!"
        stars={starsForWrongCount(questions.length - score)}
        correctCount={score}
        totalCount={questions.length}
        onExit={onExit}
        onPlayAgain={() => {
          setQuestions(challenges(kind, table))
          setScore(0)
          setIndex(0)
        }}
      />
    )
  }

  const { a, b, answer, choices, series } = question
  const select = (value: number) => {
    if (choice !== null) return
    const correct = value === answer
    setChoice(value)
    if (correct) setScore((s) => s + 1)
    playIfEnabled(soundOn, correct ? playCorrect : playWrong)
    onRecordAnswer(a, b, correct, kind === 'treasure' ? a + ' × ' + value : String(value))
  }
  return (
    <div className={'screen challenge ' + kind}>
      <button className="icon-button back-button" onClick={onExit} aria-label="Salir">
        ←
      </button>
      <h1 className="screen-title">{gameNames[kind]}</h1>
      <ProgressBar value={index / questions.length} label={`${index + 1} / ${questions.length}`} />
      <p className="screen-subtitle">
        {kind === 'balloons'
          ? '¡Pincha el globo con el resultado!'
          : kind === 'treasure'
            ? 'Elige la llave que da el número del cofre.'
            : `Cuenta de ${a} en ${a}. ¿Qué número falta?`}
      </p>
      {kind === 'balloons' && (
        <div className="question-display">
          {a} × {b}
        </div>
      )}
      {kind === 'treasure' && (
        <div className="chest">
          <img src="/art/treasure.svg" alt="" />
          <strong>{a * b}</strong>
        </div>
      )}
      {series && (
        <div className="series">
          {series.map((n) => (
            <span key={n} className={n === b ? 'blank' : ''}>
              {n === b && choice === null ? '?' : n * a}
            </span>
          ))}
        </div>
      )}
      <div className="challenge-options" key={index}>
        {choices.map((n) => (
          <button
            key={n}
            onClick={() => select(n)}
            disabled={choice !== null}
            className={choice === null ? '' : n === answer ? 'right' : n === choice ? 'wrong' : 'dim'}
          >
            {kind === 'treasure' ? (
              <>
                <KeyRound aria-hidden />
                {a} × {n}
              </>
            ) : (
              n
            )}
          </button>
        ))}
      </div>
      {choice !== null && choice !== answer && (
        <Coach
          findRows={kind === 'treasure'}
          a={kind === 'balloons' ? a : b}
          b={kind === 'balloons' ? b : a}
          choice={choice}
          message={
            kind === 'treasure'
              ? `Esa llave da ${a * choice}. Buscamos ${a * b}. Cuenta las filas de ${a} para encontrar la llave.`
              : series
                ? b === series[0]
                  ? `Empieza en ${(b + 1) * a} y retrocede ${a}. Es el salto que falta.`
                  : `El salto es de ${a}. Suma ${a} a ${(b - 1) * a} para encontrar el número que falta.`
                : undefined
          }
          onDone={() => {
            setChoice(null)
            setIndex((n) => n + 1)
          }}
        />
      )}
      <p className="explanation" role="status">
        {choice !== null && `${choice === answer ? '¡Muy bien!' : 'Recuerda'} ${a} × ${b} = ${a * b}`}
      </p>
    </div>
  )
}
