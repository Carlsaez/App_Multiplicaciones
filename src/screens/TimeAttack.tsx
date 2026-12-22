import { Coach } from '../components/Coach'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Keypad } from '../components/Keypad'
import { Results } from './Results'
import { generateRandomQuestion, type Question } from '../lib/questions'
import { playCorrect, playIfEnabled, playTimeUp, playWrong } from '../lib/sound'
import { eligibleTables } from '../lib/scoring'
import { useTimer } from '../hooks/useTimer'
import type { ProgressState } from '../lib/storage'

interface TimeAttackProps {
  progress: ProgressState
  soundOn: boolean
  onRecordAnswer: (a: number, b: number, correct: boolean, response?: string) => void
  onFinish: (score: number) => void
  onExit: () => void
}

const DURATION = 60

export function TimeAttack({ progress, soundOn, onRecordAnswer, onFinish, onExit }: TimeAttackProps) {
  // Por defecto solo pregunta de tablas ya empezadas, para no frustrar con
  // tablas que la niña todavía no ha practicado. Si no hay ninguna, usa todas.
  const tables = useMemo(() => eligibleTables(progress.tableStars), [progress.tableStars])

  const [status, setStatus] = useState<'playing' | 'finished'>('playing')
  const [question, setQuestion] = useState<Question>(() => generateRandomQuestion(tables))
  const [input, setInput] = useState('')
  const [miss, setMiss] = useState<number>()
  const [score, setScore] = useState(0)
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null)
  const reportedRef = useRef(false)

  const handleExpire = useCallback(() => setStatus('finished'), [])
  const remaining = useTimer(DURATION, handleExpire, status === 'playing', feedback === 'wrong')

  useEffect(() => {
    if (status === 'finished' && !reportedRef.current) {
      reportedRef.current = true
      onFinish(score)
      playIfEnabled(soundOn, playTimeUp)
    }
  }, [status, score, onFinish, soundOn])

  const submitValue = (raw: string) => {
    if (feedback || raw.length === 0 || status !== 'playing') return
    const value = Number(raw)
    const correct = value === question.a * question.b
    onRecordAnswer(question.a, question.b, correct, String(value))
    playIfEnabled(soundOn, correct ? playCorrect : playWrong)
    setFeedback(correct ? 'correct' : 'wrong')
    if (!correct) setMiss(value)
    if (correct) setScore((s) => s + 1)
    setInput('')
  }

  useEffect(() => {
    if (feedback !== 'correct' || status !== 'playing') return
    const id = setTimeout(() => {
      setFeedback(null)
      setQuestion(generateRandomQuestion(tables))
    }, 400)
    return () => clearTimeout(id)
  }, [feedback, status, tables])

  const handleKeypadChange = (next: string) => {
    if (feedback) return
    setInput(next)
    const expectedLength = String(question.a * question.b).length
    if (next.length >= expectedLength) {
      submitValue(next)
    }
  }

  const restart = () => {
    reportedRef.current = false
    setScore(0)
    setInput('')
    setFeedback(null)
    setQuestion(generateRandomQuestion(tables))
    setStatus('playing')
  }

  if (status === 'finished') {
    const isNewRecord = score > 0 && score > progress.timeAttackBest
    return (
      <Results
        title="¡Tiempo!"
        correctCount={score}
        totalCount={score}
        scoreLabel={`¡${score} ${score === 1 ? 'acierto' : 'aciertos'} en 60 segundos!`}
        isNewRecord={isNewRecord}
        onPlayAgain={restart}
        onExit={onExit}
      />
    )
  }

  return (
    <div className="screen time-attack-screen">
      <button className="icon-button back-button" onClick={onExit} aria-label="Salir">
        ←
      </button>
      <div className="time-attack-header">
        <span className={`time-attack-timer${remaining <= 10 ? ' time-attack-timer--urgent' : ''}`}>⏱️ {remaining}s</span>
        <span className="time-attack-score">⭐ {score}</span>
      </div>
      <div className={`question-display${feedback ? ` question-display--${feedback}` : ''}`}>
        <span>{question.display[0]}</span>
        <span className="question-display__times">×</span>
        <span>{question.display[1]}</span>
        {feedback === 'wrong' && <span>= {question.a * question.b}</span>}
      </div>
      {feedback === 'wrong' && (
        <Coach
          a={question.display[0]}
          b={question.display[1]}
          choice={miss}
          onDone={() => {
            setFeedback(null)
            setQuestion(generateRandomQuestion(tables))
          }}
        />
      )}
      <Keypad value={input} onChange={handleKeypadChange} onSubmit={() => submitValue(input)} maxLength={3} />
    </div>
  )
}
