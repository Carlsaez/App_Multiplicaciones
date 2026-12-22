import { Coach } from '../components/Coach'
import { useEffect, useReducer, useState } from 'react'
import { Mascot, type MascotMood } from '../components/Mascot'
import { ProgressBar } from '../components/ProgressBar'
import { Keypad } from '../components/Keypad'
import { Results } from './Results'
import { generateHiddenFactorQuestions, shouldAutoSubmitFactor, type HiddenFactorQuestion } from '../lib/questions'
import { playCorrect, playIfEnabled, playWrong } from '../lib/sound'
import { starsForWrongCount } from '../lib/scoring'

interface HiddenNumberProps {
  table: number | 'mix'
  soundOn: boolean
  onRecordAnswer: (a: number, b: number, correct: boolean, response?: string) => void
  onExit: () => void
}

interface HiddenState {
  queue: HiddenFactorQuestion[]
  currentIndex: number
  correctCount: number
  wrongCount: number
  input: string
  submittedValue: number | null
  status: 'playing' | 'answered' | 'finished'
}

type HiddenAction =
  | { type: 'input'; value: string }
  | { type: 'submit'; value: string }
  | { type: 'advance' }
  | { type: 'restart'; table: number | 'mix' }

function initState(table: number | 'mix'): HiddenState {
  return {
    queue: generateHiddenFactorQuestions(table),
    currentIndex: 0,
    correctCount: 0,
    wrongCount: 0,
    input: '',
    submittedValue: null,
    status: 'playing',
  }
}

function hiddenReducer(state: HiddenState, action: HiddenAction): HiddenState {
  switch (action.type) {
    case 'input':
      if (state.status !== 'playing') return state
      return { ...state, input: action.value }
    case 'submit': {
      if (state.status !== 'playing' || action.value === '') return state
      const current = state.queue[state.currentIndex]
      const value = Number(action.value)
      const expected = current.hidden === 'a' ? current.a : current.b
      const isCorrect = value === expected
      // Una pregunta fallada se repite una vez más adelante, como en Practicar,
      // pero como mucho una vez para que la ronda no crezca sin límite.
      const shouldRequeue = !isCorrect && !current.requeued
      return {
        ...state,
        submittedValue: value,
        status: 'answered',
        correctCount: state.correctCount + (isCorrect ? 1 : 0),
        wrongCount: state.wrongCount + (isCorrect ? 0 : 1),
        queue: shouldRequeue ? [...state.queue, { ...current, requeued: true }] : state.queue,
      }
    }
    case 'advance': {
      if (state.status !== 'answered') return state
      const nextIndex = state.currentIndex + 1
      const isDone = nextIndex >= state.queue.length
      return {
        ...state,
        currentIndex: nextIndex,
        input: '',
        submittedValue: null,
        status: isDone ? 'finished' : 'playing',
      }
    }
    case 'restart':
      return initState(action.table)
  }
}

export function HiddenNumber({ table, soundOn, onRecordAnswer, onExit }: HiddenNumberProps) {
  const [state, dispatch] = useReducer(hiddenReducer, table, initState)
  const [mascotMood, setMascotMood] = useState<MascotMood>('happy')

  const current = state.queue[state.currentIndex]
  const isAnswered = state.status === 'answered'
  const expectedValue = current ? (current.hidden === 'a' ? current.a : current.b) : 0
  const isCorrect = isAnswered && state.submittedValue === expectedValue

  useEffect(() => {
    if (state.status !== 'answered' || !current) return
    onRecordAnswer(current.a, current.b, isCorrect, String(state.submittedValue))
    playIfEnabled(soundOn, isCorrect ? playCorrect : playWrong)
    setMascotMood(isCorrect ? 'excited' : 'sad')

    if (!isCorrect) return
    const id = setTimeout(() => dispatch({ type: 'advance' }), 1400)
    return () => clearTimeout(id)
    // Solo queremos reaccionar cuando cambia el estado a "answered", no en
    // cada render mientras se muestra el resultado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status])

  const submit = (value: string) => dispatch({ type: 'submit', value })

  const handleKeypadChange = (next: string) => {
    dispatch({ type: 'input', value: next })
    if (shouldAutoSubmitFactor(next)) {
      setTimeout(() => submit(next), 150)
    }
  }

  const handlePlayAgain = () => {
    setMascotMood('happy')
    dispatch({ type: 'restart', table })
  }

  if (state.status === 'finished') {
    return (
      <Results
        title="¡Números encontrados!"
        stars={starsForWrongCount(state.wrongCount)}
        correctCount={state.correctCount}
        totalCount={state.correctCount + state.wrongCount}
        onPlayAgain={handlePlayAgain}
        onExit={onExit}
      />
    )
  }

  if (!current) return null

  const blankClass = `hidden-blank${isAnswered ? (isCorrect ? ' hidden-blank--correct' : ' hidden-blank--wrong') : ''}`
  const blank = <span className={blankClass}>{isAnswered ? expectedValue : state.input || '?'}</span>

  return (
    <div className="screen hidden-number-screen">
      <button className="icon-button back-button" onClick={onExit} aria-label="Salir">
        ←
      </button>
      <ProgressBar value={state.currentIndex / state.queue.length} label={`${state.currentIndex + 1} / ${state.queue.length}`} />
      <Mascot mood={mascotMood} />
      {isAnswered && !isCorrect && (
        <Coach
          findRows
          choice={state.submittedValue!}
          a={expectedValue}
          b={current.product / expectedValue}
          message={`Con ${state.submittedValue} ${state.submittedValue === 1 ? 'grupo' : 'grupos'} de ${current.product / expectedValue} tendrías ${state.submittedValue! * (current.product / expectedValue)}. Buscamos ${current.product}. Cuenta las filas para encontrar el número escondido.`}
          onDone={() => dispatch({ type: 'advance' })}
        />
      )}
      <div className="hidden-question">
        {current.hidden === 'a' ? blank : <span>{current.a}</span>}
        <span className="question-display__times">×</span>
        {current.hidden === 'b' ? blank : <span>{current.b}</span>}
        <span className="question-display__times">=</span>
        <span>{current.product}</span>
      </div>
      <Keypad value={state.input} onChange={handleKeypadChange} onSubmit={() => submit(state.input)} maxLength={2} />
    </div>
  )
}
