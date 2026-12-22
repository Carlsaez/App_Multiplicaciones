import { Coach } from '../components/Coach'
import { useMemo, useState } from 'react'
import { Mascot, type MascotMood } from '../components/Mascot'
import { ProgressBar } from '../components/ProgressBar'
import { AnswerChoices } from '../components/AnswerChoices'
import { BigButton } from '../components/BigButton'
import { Results } from './Results'
import { generateSmartReviewQuestions, type Question } from '../lib/questions'
import { getWeakestFacts } from '../lib/mastery'
import { playCorrect, playIfEnabled, playWrong } from '../lib/sound'
import type { ProgressState } from '../lib/storage'

import { correctToday, dailyGoal } from '../lib/activity'

interface SmartReviewProps {
  daily?: boolean
  progress: ProgressState
  soundOn: boolean
  onRecordAnswer: (a: number, b: number, correct: boolean, response?: string) => void
  onExit: () => void
}

type Phase = 'intro' | 'playing' | 'results'

export function SmartReview({ daily, progress, soundOn, onRecordAnswer, onExit }: SmartReviewProps) {
  const today = daily ? correctToday(progress.history) : 0
  const remaining = daily && today < dailyGoal ? dailyGoal - today : 10
  const [phase, setPhase] = useState<Phase>(daily ? 'playing' : 'intro')
  const [questions, setQuestions] = useState<Question[]>(() =>
    daily ? generateSmartReviewQuestions(progress.facts, remaining) : [],
  )
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [correctCount, setCorrectCount] = useState(0)
  const [wrongCount, setWrongCount] = useState(0)
  const [mascotMood, setMascotMood] = useState<MascotMood>('thinking')

  // Las multiplicaciones que más cuestan se calculan solo al entrar, así no
  // cambian mientras se responde la sesión en curso.
  const weakest = useMemo(() => getWeakestFacts(progress.facts, 5), [progress.facts])

  const start = () => {
    setQuestions(generateSmartReviewQuestions(progress.facts, remaining))
    setIndex(0)
    setSelected(null)
    setCorrectCount(0)
    setWrongCount(0)
    setMascotMood('thinking')
    setPhase('playing')
  }

  const current = questions[index]

  const handleSelect = (value: number) => {
    if (selected !== null || !current) return
    setSelected(value)
    const correct = value === current.a * current.b
    onRecordAnswer(current.a, current.b, correct, String(value))
    playIfEnabled(soundOn, correct ? playCorrect : playWrong)
    setMascotMood(correct ? 'excited' : 'sad')
    if (correct) setCorrectCount((c) => c + 1)
    else setWrongCount((w) => w + 1)

    if (correct) setTimeout(advance, 900)
  }

  const advance = () => {
    if (index + 1 >= questions.length) {
      setPhase('results')
    } else {
      setIndex((i) => i + 1)
      setSelected(null)
    }
  }

  if (phase === 'intro') {
    return (
      <div className="screen smart-review-screen">
        <button className="icon-button back-button" onClick={onExit} aria-label="Salir">
          ←
        </button>
        <Mascot mood="thinking" message="Vamos a repasar juntos" />
        <h1 className="screen-title">Repaso inteligente</h1>
        {weakest.length > 0 ? (
          <>
            <p className="screen-subtitle">Estas están casi. ¡Un poco más de práctica y las tendrás!</p>
            <ul className="weak-facts-list">
              {weakest.map((f) => (
                <li key={`${f.a}x${f.b}`} className="weak-facts-list__item">
                  {f.a} × {f.b}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="screen-subtitle">¡Aún no tienes multiplicaciones difíciles! Vamos a repasar un poco de todo.</p>
        )}
        <BigButton onClick={start}>Empezar repaso</BigButton>
      </div>
    )
  }

  if (phase === 'results') {
    return (
      <Results
        title={daily ? (today >= dailyGoal ? '¡Reto conseguido!' : '¡Ronda completada!') : '¡Repaso completado!'}
        celebrate={daily && today >= dailyGoal}
        scoreLabel={daily ? `${correctCount} de ${questions.length} en esta ronda · ${today} aciertos hoy` : undefined}
        playAgainLabel={daily && today < dailyGoal ? 'Continuar reto' : undefined}
        correctCount={correctCount}
        totalCount={correctCount + wrongCount}
        onPlayAgain={start}
        onExit={onExit}
      />
    )
  }

  if (!current) return null

  return (
    <div className="screen smart-review-screen">
      <button className="icon-button back-button" onClick={onExit} aria-label="Salir">
        ←
      </button>
      {daily && <h1 className="screen-title">Reto diario</h1>}
      <ProgressBar value={index / questions.length} label={`${index + 1} / ${questions.length}`} />
      <Mascot mood={mascotMood} />
      <div className="question-display">
        <span>{current.display[0]}</span>
        <span className="question-display__times">×</span>
        <span>{current.display[1]}</span>
      </div>
      {selected !== null && selected !== current.a * current.b && (
        <Coach a={current.display[0]} b={current.display[1]} choice={selected} onDone={advance} />
      )}
      <AnswerChoices
        choices={current.choices}
        onSelect={handleSelect}
        disabled={selected !== null}
        correctValue={selected !== null ? current.a * current.b : undefined}
        selectedValue={selected}
      />
    </div>
  )
}
