import { useEffect } from 'react'
import confetti from 'canvas-confetti'
import { Mascot } from '../components/Mascot'
import { StarRating } from '../components/StarRating'
import { BigButton } from '../components/BigButton'
import type { StarCount } from '../lib/storage'

interface ResultsProps {
  title: string
  stars?: StarCount
  correctCount: number
  totalCount: number
  /** Texto alternativo a "X de Y correctas", para modos como el contrarreloj. */
  scoreLabel?: string
  isNewRecord?: boolean
  /** Fuerza el confeti aunque no haya 3 estrellas ni récord (p. ej. ganar una carrera o un duelo). */
  celebrate?: boolean
  onPlayAgain: () => void
  onExit: () => void
  playAgainLabel?: string
  exitLabel?: string
}

export function Results({
  title,
  stars,
  correctCount,
  totalCount,
  scoreLabel,
  isNewRecord,
  celebrate: forceCelebrate,
  onPlayAgain,
  onExit,
  playAgainLabel = 'Jugar otra vez',
  exitLabel = 'Volver al inicio',
}: ResultsProps) {
  const celebrate = stars === 3 || Boolean(isNewRecord) || Boolean(forceCelebrate)

  useEffect(() => {
    if (!celebrate) return
    void confetti({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.6 },
      colors: ['#7c4dff', '#ff6ec7', '#ffd54a', '#4caf50'],
    })
  }, [celebrate])

  return (
    <div className="screen results-screen">
      <Mascot mood={celebrate ? 'celebrating' : 'happy'} />
      <h1 className="screen-title">{title}</h1>
      {stars !== undefined && <StarRating stars={stars} size="lg" animate />}
      {isNewRecord && <p className="results-record">🏆 ¡Nuevo récord!</p>}
      <p className="results-score">{scoreLabel ?? `${correctCount} de ${totalCount} correctas`}</p>
      <div className="results-actions">
        <BigButton onClick={onPlayAgain} variant="primary">
          {playAgainLabel}
        </BigButton>
        <BigButton onClick={onExit} variant="ghost">
          {exitLabel}
        </BigButton>
      </div>
    </div>
  )
}
