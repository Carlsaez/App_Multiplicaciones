import { useMemo, useRef, useState } from 'react'
import { Mascot, type MascotMood } from '../components/Mascot'
import { ProgressBar } from '../components/ProgressBar'
import { AnswerChoices } from '../components/AnswerChoices'
import { BigButton } from '../components/BigButton'
import { Results } from './Results'
import { generateSmartReviewQuestions, type Question } from '../lib/questions'
import { getWeakestFacts } from '../lib/mastery'
import { playCorrect, playIfEnabled, playWrong } from '../lib/sound'
import type { ProgressState } from '../lib/storage'

interface SmartReviewProps {
  progress: ProgressState
  soundOn: boolean
  onRecordAnswer: (a: number, b: number, correct: boolean) => void
  onExit: () => void
}

type Phase = 'intro' | 'playing' | 'results'

export function SmartReview({ progress, soundOn, onRecordAnswer, onExit }: SmartReviewProps) {
  const [phase, setPhase] = useState<Phase>('intro')
  const [questions, setQuestions] = useState<Question[]>([])
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [correctCount, setCorrectCount] = useState(0)
  const [wrongCount, setWrongCount] = useState(0)
  const [mascotMood, setMascotMood] = useState<MascotMood>('thinking')
  const reportedRef = useRef(false)

  // Las multiplicaciones que más cuestan se calculan solo al entrar, así no
  // cambian mientras se responde la sesión en curso.
  const weakest = useMemo(() => getWeakestFacts(progress.facts, 5), [progress.facts])

  const start = () => {
    setQuestions(generateSmartReviewQuestions(progress.facts, 10))
    setIndex(0)
    setSelected(null)
    setCorrectCount(0)
    setWrongCount(0)
    setMascotMood('thinking')
    reportedRef.current = false
    setPhase('playing')
  }

  const current = questions[index]

  const handleSelect = (value: number) => {
    if (selected !== null || !current) return
    setSelected(value)
    const correct = value === current.a * current.b
    onRecordAnswer(current.a, current.b, correct)
    playIfEnabled(soundOn, correct ? playCorrect : playWrong)
    setMascotMood(correct ? 'excited' : 'sad')
    if (correct) setCorrectCount((c) => c + 1)
    else setWrongCount((w) => w + 1)

    setTimeout(() => {
      if (index + 1 >= questions.length) {
        setPhase('results')
      } else {
        setIndex((i) => i + 1)
        setSelected(null)
      }
    }, 1400)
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
        title="¡Repaso completado!"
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
      <ProgressBar value={index / questions.length} label={`${index + 1} / ${questions.length}`} />
      <Mascot mood={mascotMood} />
      <div className="question-display">
        <span>{current.display[0]}</span>
        <span className="question-display__times">×</span>
        <span>{current.display[1]}</span>
      </div>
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
