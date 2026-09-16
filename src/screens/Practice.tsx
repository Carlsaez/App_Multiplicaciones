import { useEffect, useReducer, useRef, useState } from 'react'
import { Mascot, type MascotMood } from '../components/Mascot'
import { ProgressBar } from '../components/ProgressBar'
import { AnswerChoices } from '../components/AnswerChoices'
import { Results } from './Results'
import { generateTablePracticeQuestions, type Question } from '../lib/questions'
import { playCorrect, playIfEnabled, playWrong } from '../lib/sound'
import type { StarCount } from '../lib/storage'

interface PracticeProps {
  table: number
  soundOn: boolean
  onRecordAnswer: (a: number, b: number, correct: boolean) => void
  onFinish: (stars: StarCount) => void
  onExit: () => void
}

interface PracticeState {
  queue: Question[]
  currentIndex: number
  correctCount: number
  wrongCount: number
  selected: number | null
  status: 'playing' | 'answered' | 'finished'
}

type PracticeAction = { type: 'answer'; value: number } | { type: 'advance' } | { type: 'restart'; table: number }

function initState(table: number): PracticeState {
  return {
    queue: generateTablePracticeQuestions(table),
    currentIndex: 0,
    correctCount: 0,
    wrongCount: 0,
    selected: null,
    status: 'playing',
  }
}

function practiceReducer(state: PracticeState, action: PracticeAction): PracticeState {
  switch (action.type) {
    case 'answer': {
      if (state.status !== 'playing') return state
      const current = state.queue[state.currentIndex]
      const isCorrect = action.value === current.a * current.b
      // Una pregunta fallada se repite una vez más adelante en la ronda,
      // pero como mucho una vez, para que la ronda no crezca sin límite.
      const shouldRequeue = !isCorrect && !current.requeued
      return {
        ...state,
        selected: action.value,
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
        selected: null,
        status: isDone ? 'finished' : 'playing',
      }
    }
    case 'restart':
      return initState(action.table)
  }
}

function starsFor(wrongCount: number): StarCount {
  if (wrongCount === 0) return 3
  if (wrongCount <= 2) return 2
  return 1
}

export function Practice({ table, soundOn, onRecordAnswer, onFinish, onExit }: PracticeProps) {
  const [state, dispatch] = useReducer(practiceReducer, table, initState)
  const [mascotMood, setMascotMood] = useState<MascotMood>('happy')
  const reportedRef = useRef(false)

  const current = state.queue[state.currentIndex]

  useEffect(() => {
    if (state.status !== 'answered' || !current) return
    const isCorrect = state.selected === current.a * current.b
    onRecordAnswer(current.a, current.b, isCorrect)
    playIfEnabled(soundOn, isCorrect ? playCorrect : playWrong)
    setMascotMood(isCorrect ? 'excited' : 'sad')

    const id = setTimeout(() => dispatch({ type: 'advance' }), 1400)
    return () => clearTimeout(id)
    // Solo queremos reaccionar cuando cambia el estado a "answered", no en
    // cada render mientras se muestra el resultado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status])

  useEffect(() => {
    if (state.status === 'finished' && !reportedRef.current) {
      reportedRef.current = true
      onFinish(starsFor(state.wrongCount))
    }
  }, [state.status, state.wrongCount, onFinish])

  const handlePlayAgain = () => {
    reportedRef.current = false
    setMascotMood('happy')
    dispatch({ type: 'restart', table })
  }

  if (state.status === 'finished') {
    return (
      <Results
        title={`¡Tabla del ${table} completada!`}
        stars={starsFor(state.wrongCount)}
        correctCount={state.correctCount}
        totalCount={state.correctCount + state.wrongCount}
        onPlayAgain={handlePlayAgain}
        onExit={onExit}
      />
    )
  }

  return (
    <div className="screen practice-screen">
      <button className="icon-button back-button" onClick={onExit} aria-label="Salir">
        ←
      </button>
      <ProgressBar value={state.currentIndex / state.queue.length} label={`${state.currentIndex + 1} / ${state.queue.length}`} />
      <Mascot mood={mascotMood} />
      <div className="question-display">
        <span>{current.display[0]}</span>
        <span className="question-display__times">×</span>
        <span>{current.display[1]}</span>
      </div>
      <AnswerChoices
        choices={current.choices}
        onSelect={(value) => dispatch({ type: 'answer', value })}
        disabled={state.status !== 'playing'}
        correctValue={state.status === 'answered' ? current.a * current.b : undefined}
        selectedValue={state.selected}
      />
    </div>
  )
}
