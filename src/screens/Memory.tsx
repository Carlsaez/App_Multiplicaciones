import { RoundContext } from '../hooks/round'
import { useContext, useEffect, useRef, useState } from 'react'
import { Results } from './Results'
import { generateMemoryPairs, shuffle } from '../lib/questions'
import { playCorrect, playIfEnabled, playWrong } from '../lib/sound'

interface MemoryProps {
  table: number | 'mix'
  soundOn: boolean
  bestMoves: Record<string, number>
  onFinish: (boardKey: string, moves: number) => void
  onExit: () => void
}

interface Card {
  id: string
  pairId: string
  label: string
  a: number
  b: number
}

type PairCount = 8 | 10

function buildBoardKey(table: number | 'mix', pairCount: PairCount): string {
  return `${table}-${pairCount}`
}

function pickPairCount(table: number | 'mix'): PairCount {
  if (typeof window === 'undefined') return 8
  return table === 'mix' && window.innerWidth >= 768 ? 10 : 8
}

function buildCards(table: number | 'mix', pairCount: PairCount): Card[] {
  const pairs = generateMemoryPairs(table, pairCount)
  const cards: Card[] = pairs.flatMap((pair) => [
    { a: pair.a, b: pair.b, id: `${pair.id}-q`, pairId: pair.id, label: `${pair.a} × ${pair.b}` },
    { a: pair.a, b: pair.b, id: `${pair.id}-r`, pairId: pair.id, label: String(pair.product) },
  ])
  return shuffle(cards)
}

export function Memory({ table, soundOn, bestMoves, onFinish, onExit }: MemoryProps) {
  const [pairCount, setPairCount] = useState<PairCount>(() => pickPairCount(table))
  const [cards, setCards] = useState<Card[]>(() => buildCards(table, pairCount))
  const [flipped, setFlipped] = useState<string[]>([])
  const [solved, setSolved] = useState<Set<string>>(new Set())
  const [tip, setTip] = useState('Busca una multiplicación y su resultado.')
  const [moves, setMoves] = useState(0)
  const [busy, setBusy] = useState(false)
  const reportedRef = useRef(false)
  const gridRef = useRef<HTMLDivElement>(null)
  const [gridHeight, setGridHeight] = useState<number | null>(null)

  useEffect(() => {
    const el = gridRef.current
    if (!el) return

    const updateHeight = () => {
      const top = el.getBoundingClientRect().top
      const available = window.innerHeight - top - 16
      setGridHeight(Math.max(available, 220))
    }

    updateHeight()
    window.addEventListener('resize', updateHeight)
    window.addEventListener('orientationchange', updateHeight)
    return () => {
      window.removeEventListener('resize', updateHeight)
      window.removeEventListener('orientationchange', updateHeight)
    }
  }, [pairCount])

  const boardKey = buildBoardKey(table, pairCount)
  const totalPairs = cards.length / 2
  const isComplete = totalPairs > 0 && solved.size === totalPairs

  useEffect(() => {
    if (isComplete && !reportedRef.current) {
      reportedRef.current = true
      onFinish(boardKey, moves)
    }
  }, [isComplete, moves, boardKey, onFinish])

  const { move } = useContext(RoundContext)
  const flipCard = (card: Card) => {
    if (busy || isComplete) return
    if (flipped.includes(card.id) || solved.has(card.pairId)) return

    if (flipped.length === 0) {
      setFlipped([card.id])
      return
    }

    const firstId = flipped[0]
    const firstCard = cards.find((c) => c.id === firstId)
    if (!firstCard) return

    setFlipped([firstId, card.id])
    setBusy(true)
    setMoves((m) => m + 1)

    const isMatch = firstCard.pairId === card.pairId
    move(isMatch)
    if (isMatch) {
      setTip(`¡Pareja! ${card.a} × ${card.b} = ${card.a * card.b}`)
      playIfEnabled(soundOn, playCorrect)
      setTimeout(() => {
        setSolved((prev) => new Set(prev).add(card.pairId))
        setFlipped([])
        setBusy(false)
      }, 500)
    } else {
      const operation = firstCard.id.endsWith('-q') ? firstCard : card
      setTip(
        firstCard.id.at(-1) === card.id.at(-1)
          ? 'Prueba con una operación y un número.'
          : `Para ${operation.a} × ${operation.b}, busca el ${operation.a * operation.b}. ¡Recuerda su sitio!`,
      )
      playIfEnabled(soundOn, playWrong)
      setTimeout(() => {
        setFlipped([])
        setBusy(false)
      }, 900)
    }
  }

  const restart = () => {
    reportedRef.current = false
    const nextPairCount = pickPairCount(table)
    setPairCount(nextPairCount)
    setCards(buildCards(table, nextPairCount))
    setFlipped([])
    setSolved(new Set())
    setTip('Busca una multiplicación y su resultado.')
    setMoves(0)
    setBusy(false)
  }

  if (isComplete) {
    const previousBest = bestMoves[boardKey]
    const isNewRecord = previousBest === undefined || moves < previousBest
    return (
      <Results
        title="¡Todas las parejas encontradas!"
        correctCount={totalPairs}
        totalCount={totalPairs}
        scoreLabel={`Lo lograste en ${moves} ${moves === 1 ? 'intento' : 'intentos'}`}
        isNewRecord={isNewRecord}
        onPlayAgain={restart}
        onExit={onExit}
      />
    )
  }

  return (
    <div className="screen memory-screen">
      <button className="icon-button back-button" onClick={onExit} aria-label="Salir">
        ←
      </button>
      <div className="memory-header">
        <span>Intentos · {moves}</span>
        <small role="status">{tip}</small>
      </div>
      <div
        ref={gridRef}
        className={`memory-grid memory-grid--${pairCount}`}
        style={gridHeight ? { height: gridHeight } : undefined}
      >
        {cards.map((card) => {
          const isFlipped = flipped.includes(card.id) || solved.has(card.pairId)
          const classNames = [
            'memory-card',
            isFlipped ? 'memory-card--flipped' : '',
            solved.has(card.pairId) ? 'memory-card--solved' : '',
          ]
            .filter(Boolean)
            .join(' ')
          return (
            <button
              key={card.id}
              className={classNames}
              onClick={() => flipCard(card)}
              aria-label={isFlipped ? card.label : 'Carta boca abajo'}
            >
              <span className="memory-card__face memory-card__face--back">?</span>
              <span className="memory-card__face memory-card__face--front">{card.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
