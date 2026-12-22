import { RoundContext } from '../hooks/round'
import { type ReactNode, useContext, useEffect, useState } from 'react'
import confetti from 'canvas-confetti'
import { Mascot } from '../components/Mascot'
import { StarRating } from '../components/StarRating'
import { BigButton } from '../components/BigButton'
import type { StarCount } from '../lib/storage'

interface ResultsProps {
  title: string
  reward?: ReactNode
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
  reward,
  stars,
  correctCount,
  totalCount,
  scoreLabel,
  isNewRecord: record,
  celebrate: forceCelebrate,
  onPlayAgain,
  onExit,
  playAgainLabel = 'Jugar otra vez',
  exitLabel = 'Volver al inicio',
}: ResultsProps) {
  // Al guardar el récord cambian las props de la partida ya terminada.
  const [isNewRecord] = useState(record)
  const { finish } = useContext(RoundContext)
  useEffect(finish, [finish])
  const celebrate = stars === 3 || Boolean(isNewRecord) || Boolean(forceCelebrate)

  useEffect(() => {
    if (!celebrate) return
    void confetti({
      disableForReducedMotion: true,
      particleCount: 120,
      spread: 80,
      origin: { y: 0.6 },
      colors: ['#7c4dff', '#ff6ec7', '#ffd54a', '#4caf50'],
    })
  }, [celebrate])

  return (
    <div className="screen results-screen">
      {reward ?? <Mascot mood={celebrate ? 'celebrating' : 'happy'} />}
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
