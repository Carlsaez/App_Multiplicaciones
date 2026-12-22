import { Coach } from '../components/Coach'
import { useEffect, useRef, useState } from 'react'
import { Mascot, type MascotMood } from '../components/Mascot'
import { Results } from './Results'
import { findBingoLines, generateBingoBoard, shuffle, type BingoCell, type BingoSize } from '../lib/questions'
import { playCorrect, playIfEnabled, playStar, playWrong } from '../lib/sound'

interface BingoProps {
  table: number | 'mix'
  soundOn: boolean
  bestTimes: Record<string, number>
  onRecordAnswer: (a: number, b: number, correct: boolean, response?: string) => void
  onFinish: (boardKey: string, seconds: number) => void
  onExit: () => void
}

interface Board {
  cells: BingoCell[]
  marked: boolean[]
  /** Índices de celda que aún quedan por preguntar, en orden aleatorio; la actual es `queue[0]`. */
  queue: number[]
}

function boardSize(table: number | 'mix'): BingoSize {
  // Una tabla sola solo tiene 9 productos distintos posibles, así que el
  // cartón es más pequeño; la mezcla tiene productos de sobra para un 4×4.
  return table === 'mix' ? 4 : 3
}

function buildBoard(table: number | 'mix', size: BingoSize): Board {
  const cells = generateBingoBoard(table, size)
  return { cells, marked: new Array(cells.length).fill(false), queue: shuffle(cells.map((_, i) => i)) }
}

function secondsSince(startedAt: number): number {
  return Math.round((Date.now() - startedAt) / 1000)
}

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function Bingo({ table, soundOn, bestTimes, onRecordAnswer, onFinish, onExit }: BingoProps) {
  const size = boardSize(table)
  const boardKey = `${table}-${size}`

  const [board, setBoard] = useState<Board>(() => buildBoard(table, size))
  const [wrongCount, setWrongCount] = useState(0)
  const [shakeIndex, setShakeIndex] = useState<number | null>(null)
  const [pause, setPause] = useState(0)
  const [linesDone, setLinesDone] = useState(0)
  const [lineFlash, setLineFlash] = useState(false)
  const [mascotMood, setMascotMood] = useState<MascotMood>('happy')
  const [startedAt, setStartedAt] = useState(() => Date.now())
  const [elapsed, setElapsed] = useState<number | null>(null)
  const reportedRef = useRef(false)

  const { cells, marked, queue } = board
  const isComplete = queue.length === 0

  useEffect(() => {
    if (isComplete && elapsed !== null && !reportedRef.current) {
      reportedRef.current = true
      onFinish(boardKey, elapsed)
    }
  }, [isComplete, elapsed, boardKey, onFinish])

  const tapCell = (i: number, at: number) => {
    if (isComplete || shakeIndex !== null || marked[i]) return

    const current = cells[queue[0]]
    const tapped = cells[i]
    const isCorrect = tapped.product === current.product
    onRecordAnswer(current.a, current.b, isCorrect, String(tapped.product))

    if (!isCorrect) {
      setWrongCount((w) => w + 1)
      setMascotMood('sad')
      playIfEnabled(soundOn, playWrong)
      setShakeIndex(i)
      setPause(at)
      return
    }

    setMascotMood('excited')
    playIfEnabled(soundOn, playCorrect)

    const nextMarked = [...marked]
    nextMarked[i] = true
    const nextQueue = queue.slice(1)
    setBoard({ cells, marked: nextMarked, queue: nextQueue })

    const newLines = findBingoLines(nextMarked, size).length
    if (newLines > linesDone) {
      setLinesDone(newLines)
      playIfEnabled(soundOn, playStar)
      setLineFlash(true)
      setTimeout(() => setLineFlash(false), 1100)
    }

    if (nextQueue.length === 0) {
      setElapsed(secondsSince(startedAt))
    }
  }

  const restart = () => {
    reportedRef.current = false
    setBoard(buildBoard(table, size))
    setWrongCount(0)
    setShakeIndex(null)
    setPause(0)
    setLinesDone(0)
    setLineFlash(false)
    setMascotMood('happy')
    setElapsed(null)
    setStartedAt(Date.now())
  }

  if (isComplete && elapsed !== null) {
    const previousBest = bestTimes[boardKey]
    const isNewRecord = previousBest === undefined || elapsed < previousBest
    return (
      <Results
        title="¡Bingo!"
        correctCount={cells.length}
        totalCount={cells.length}
        scoreLabel={`Cartón lleno en ${formatTime(elapsed)} con ${wrongCount} ${wrongCount === 1 ? 'fallo' : 'fallos'}`}
        isNewRecord={isNewRecord}
        onPlayAgain={restart}
        onExit={onExit}
      />
    )
  }

  const current = cells[queue[0]]

  return (
    <div className="screen bingo-screen">
      <button className="icon-button back-button" onClick={onExit} aria-label="Salir">
        ←
      </button>
      <div className="bingo-header">
        <span>❌ Fallos: {wrongCount}</span>
        <span>📏 Líneas: {linesDone}</span>
      </div>
      {lineFlash && <p className="bingo-line-flash">¡Línea!</p>}
      <Mascot mood={mascotMood} />
      {shakeIndex !== null && (
        <Coach
          a={current.display[0]}
          b={current.display[1]}
          choice={cells[shakeIndex].product}
          next="Volver al cartón"
          onDone={() => {
            setStartedAt(startedAt + Date.now() - pause)
            setShakeIndex(null)
          }}
        />
      )}
      <div className="question-display">
        <span>{current.display[0]}</span>
        <span className="question-display__times">×</span>
        <span>{current.display[1]}</span>
      </div>
      <div className={`bingo-grid bingo-grid--${size}`}>
        {cells.map((cell, i) => {
          const classNames = ['bingo-cell', marked[i] ? 'bingo-cell--marked' : '', shakeIndex === i ? 'bingo-cell--shake' : '']
            .filter(Boolean)
            .join(' ')
          return (
            <button
              key={`${cell.a}x${cell.b}`}
              type="button"
              className={classNames}
              onClick={() => tapCell(i, Date.now())}
              disabled={marked[i] || shakeIndex !== null}
            >
              {marked[i] ? '✓' : cell.product}
            </button>
          )
        })}
      </div>
    </div>
  )
}
