import { Coach } from '../components/Coach'
import { useEffect, useRef, useState } from 'react'
import { Mascot, type MascotMood } from '../components/Mascot'
import { ProgressBar } from '../components/ProgressBar'
import { Results } from './Results'
import { generateTrueFalseRound, type TrueFalseStatement } from '../lib/questions'
import { playCorrect, playIfEnabled, playStar, playTimeUp, playWrong } from '../lib/sound'
import { eligibleTables, starsForRatio } from '../lib/scoring'
import { useTimer } from '../hooks/useTimer'
import type { ProgressState } from '../lib/storage'

interface TrueFalseProps {
  progress: ProgressState
  soundOn: boolean
  onRecordAnswer: (a: number, b: number, correct: boolean, response?: string) => void
  onFinish: (score: number) => void
  onExit: () => void
}

const DURATION = 60
const ROUND_LENGTH = 20
const STREAK_MILESTONE = 5

export function TrueFalse({ progress, soundOn, onRecordAnswer, onFinish, onExit }: TrueFalseProps) {
  const [status, setStatus] = useState<'playing' | 'finished'>('playing')
  const [round, setRound] = useState<TrueFalseStatement[]>(() =>
    generateTrueFalseRound(eligibleTables(progress.tableStars), ROUND_LENGTH),
  )
  const [index, setIndex] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [wrongCount, setWrongCount] = useState(0)
  const [streak, setStreak] = useState(0)
  const [bestStreak, setBestStreak] = useState(0)
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null)
  const [mascotMood, setMascotMood] = useState<MascotMood>('happy')
  const reportedRef = useRef(false)

  const handleExpire = () => setStatus('finished')
  const remaining = useTimer(DURATION, handleExpire, status === 'playing', feedback === 'wrong')

  const totalAnswered = correctCount + wrongCount

  useEffect(() => {
    if (status === 'finished' && !reportedRef.current) {
      reportedRef.current = true
      onFinish(correctCount)
      // Si aún quedaban afirmaciones por responder es que se acabó el tiempo;
      // si no, la ronda terminó porque ya se respondieron las 20.
      if (totalAnswered < round.length) playIfEnabled(soundOn, playTimeUp)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  const current = round[index]

  const answer = (saidTrue: boolean) => {
    if (feedback !== null || status !== 'playing' || !current) return

    const correct = saidTrue === current.isTrue
    onRecordAnswer(current.a, current.b, correct, current.shown + (saidTrue ? ' · Verdad' : ' · Mentira'))
    setFeedback(correct ? 'correct' : 'wrong')
    setMascotMood(correct ? 'excited' : 'sad')

    if (correct) {
      setCorrectCount((c) => c + 1)
      const nextStreak = streak + 1
      setStreak(nextStreak)
      setBestStreak((best) => Math.max(best, nextStreak))
      playIfEnabled(soundOn, nextStreak % STREAK_MILESTONE === 0 ? playStar : playCorrect)
    } else {
      setWrongCount((w) => w + 1)
      setStreak(0)
      playIfEnabled(soundOn, playWrong)
    }
  }

  useEffect(() => {
    if (feedback !== 'correct' || status !== 'playing') return
    const id = setTimeout(() => {
      setFeedback(null)
      if (index + 1 >= round.length) {
        setStatus('finished')
      } else {
        setIndex((i) => i + 1)
      }
    }, 700)
    return () => clearTimeout(id)
  }, [feedback, status, index, round.length])

  const restart = () => {
    reportedRef.current = false
    setRound(generateTrueFalseRound(eligibleTables(progress.tableStars), ROUND_LENGTH))
    setIndex(0)
    setCorrectCount(0)
    setWrongCount(0)
    setStreak(0)
    setBestStreak(0)
    setFeedback(null)
    setMascotMood('happy')
    setStatus('playing')
  }

  if (status === 'finished') {
    const isNewRecord = correctCount > 0 && correctCount > progress.trueFalseBest
    return (
      <Results
        title="¡Ronda completada!"
        stars={starsForRatio(correctCount, totalAnswered)}
        correctCount={correctCount}
        totalCount={totalAnswered}
        scoreLabel={`${correctCount} de ${totalAnswered} · mejor racha ${bestStreak}`}
        isNewRecord={isNewRecord}
        onPlayAgain={restart}
        onExit={onExit}
      />
    )
  }

  if (!current) return null

  return (
    <div className="screen true-false-screen">
      <button className="icon-button back-button" onClick={onExit} aria-label="Salir">
        ←
      </button>
      <div className="time-attack-header">
        <span className={`time-attack-timer${remaining <= 10 ? ' time-attack-timer--urgent' : ''}`}>⏱️ {remaining}s</span>
        <span className="time-attack-score">🔥 {streak}</span>
      </div>
      <ProgressBar value={index / round.length} label={`${index + 1} / ${round.length}`} />
      <Mascot mood={mascotMood} />
      <div className={`question-display${feedback ? ` question-display--${feedback}` : ''}`}>
        <span>{current.display[0]}</span>
        <span className="question-display__times">×</span>
        <span>{current.display[1]}</span>
        <span className="question-display__times">=</span>
        <span>{current.shown}</span>
      </div>
      {feedback && !current.isTrue && (
        <p role="status">
          La solución es {current.a} × {current.b} = {current.a * current.b}
        </p>
      )}
      {feedback === 'wrong' && (
        <Coach
          a={current.display[0]}
          b={current.display[1]}
          message={current.isTrue ? `La igualdad sí es cierta. Comprueba cómo llegamos a ${current.shown}.` : undefined}
          choice={current.shown}
          onDone={() => {
            setFeedback(null)
            if (index + 1 >= round.length) setStatus('finished')
            else setIndex((i) => i + 1)
          }}
        />
      )}
      <div className="tf-buttons">
        <button type="button" className="tf-button tf-button--true" onClick={() => answer(true)} disabled={feedback !== null}>
          ✓ Verdad
        </button>
        <button type="button" className="tf-button tf-button--false" onClick={() => answer(false)} disabled={feedback !== null}>
          ✗ Mentira
        </button>
      </div>
    </div>
  )
}
