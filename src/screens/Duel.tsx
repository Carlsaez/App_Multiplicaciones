import { Coach } from '../components/Coach'
import { RoundContext } from '../hooks/round'
import { useContext, useEffect, useMemo, useReducer, useState, type Dispatch } from 'react'
import { Mascot } from '../components/Mascot'
import { BigButton } from '../components/BigButton'
import { AnswerChoices } from '../components/AnswerChoices'
import { Results } from './Results'
import {
  DUEL_LOCK_MS,
  DUEL_MAX_ROUNDS,
  DUEL_TARGET_POINTS,
  duelReducer,
  duelWinner,
  initDuel,
  type DuelAction,
  type DuelState,
  type Player,
} from '../lib/duel'
import { playIfEnabled, playStar, playWrong } from '../lib/sound'
import { eligibleTables } from '../lib/scoring'
import type { ProgressState } from '../lib/storage'

interface DuelProps {
  progress: ProgressState
  soundOn: boolean
  onExit: () => void
}

export function Duel({ progress, soundOn, onExit }: DuelProps) {
  const tables = useMemo(() => eligibleTables(progress.tableStars), [progress.tableStars])
  const [started, setStarted] = useState(false)

  if (!started) {
    return (
      <div className="screen duel-intro-screen">
        <button className="icon-button back-button" onClick={onExit} aria-label="Salir">
          ←
        </button>
        <Mascot mood="excited" message="¡Un reto a dos!" />
        <h1 className="screen-title">Duelo a dos</h1>
        <p className="screen-subtitle">
          Poneos uno enfrente del otro, cada uno mirando su mitad de la pantalla. Gana el primero en llegar a {DUEL_TARGET_POINTS}{' '}
          puntos, o quien vaya ganando cuando se acaben las {DUEL_MAX_ROUNDS} preguntas.
        </p>
        <BigButton onClick={() => setStarted(true)}>¡Empezar duelo!</BigButton>
      </div>
    )
  }

  return <DuelGame tables={tables} soundOn={soundOn} onExit={onExit} />
}

interface DuelGameProps {
  tables: number[]
  soundOn: boolean
  onExit: () => void
}

function DuelGame({ tables, soundOn, onExit }: DuelGameProps) {
  const [state, dispatch] = useReducer(duelReducer, tables, initDuel)

  const [miss, setMiss] = useState<number | null>(null)
  const advance = () => {
    setMiss(null)
    dispatch({ type: 'next' })
  }
  const answer: Dispatch<DuelAction> = (action) => {
    if (action.type === 'answer' && action.value !== state.question.a * state.question.b) setMiss(action.value)
    dispatch(action)
  }

  // Al cerrarse una ronda (alguien acierta, o fallan los dos), una pausa
  // breve para que se vea el resultado antes de pasar a la siguiente.
  useEffect(() => {
    if (state.status !== 'round-over') return
    if (state.roundWinner !== null) playIfEnabled(soundOn, playStar)
    if (miss !== null) return
    const id = setTimeout(() => dispatch({ type: 'next' }), 1400)
    return () => clearTimeout(id)
  }, [state.status, state.roundWinner, soundOn, miss])

  // Cada jugador bloqueado por fallar se desbloquea solo a los 3 segundos.
  useEffect(() => {
    const timeouts: number[] = []
    for (const player of [0, 1] as const) {
      if (state.locked[player]) {
        timeouts.push(window.setTimeout(() => dispatch({ type: 'unlock', player }), DUEL_LOCK_MS))
      }
    }
    return () => timeouts.forEach((id) => window.clearTimeout(id))
  }, [state.locked])

  const restart = () => dispatch({ type: 'restart', tables })

  if (state.status === 'finished') {
    const winner = duelWinner(state.scores)
    const title = winner === 'tie' ? '¡Empate!' : winner === 0 ? '¡Gana quien está abajo!' : '¡Gana quien está arriba!'
    return (
      <Results
        title={title}
        celebrate={winner !== 'tie'}
        correctCount={state.scores[0]}
        totalCount={state.scores[0] + state.scores[1]}
        scoreLabel={`${state.scores[1]} a ${state.scores[0]}`}
        onPlayAgain={restart}
        onExit={onExit}
        playAgainLabel="Otro duelo"
      />
    )
  }

  return (
    <div className="screen duel-screen">
      {state.status === 'round-over' && miss !== null && (
        <Coach a={state.question.display[0]} b={state.question.display[1]} choice={miss} onDone={advance} />
      )}
      <DuelHalf player={1} state={state} dispatch={answer} soundOn={soundOn} className="duel-half--top" />
      <div className="duel-divider">
        <div className="duel-divider__info">
          <span className="duel-score">
            {state.scores[1]} : {state.scores[0]}
          </span>
          <span className="duel-round">
            Ronda {state.round} de {DUEL_MAX_ROUNDS}
          </span>
        </div>
        <button type="button" className="duel-exit" onClick={onExit} aria-label="Salir">
          ✕
        </button>
      </div>
      <DuelHalf player={0} state={state} dispatch={answer} soundOn={soundOn} className="duel-half--bottom" />
    </div>
  )
}

interface DuelHalfProps {
  player: Player
  state: DuelState
  dispatch: Dispatch<DuelAction>
  soundOn: boolean
  className: string
}

function DuelHalf({ player, state, dispatch, soundOn, className }: DuelHalfProps) {
  const isRoundOver = state.status === 'round-over'
  // Mientras la ronda sigue en juego, un jugador bloqueado ve el aviso de
  // espera; en cuanto la ronda termina (incluso si acabó con los dos
  // bloqueados) se les enseña a ambos la respuesta correcta.
  const showLockOverlay = state.locked[player] && state.status === 'playing'
  const disabled = state.status !== 'playing' || state.locked[player]

  const { move } = useContext(RoundContext)
  const handleSelect = (value: number) => {
    if (disabled) return
    move(value === state.question.a * state.question.b)
    if (value !== state.question.a * state.question.b) {
      playIfEnabled(soundOn, playWrong)
    }
    dispatch({ type: 'answer', player, value })
  }

  return (
    <div className={`duel-half ${className}${showLockOverlay ? ' duel-half--locked' : ''}`}>
      <div className="question-display">
        <span>{state.question.display[0]}</span>
        <span className="question-display__times">×</span>
        <span>{state.question.display[1]}</span>
      </div>
      {showLockOverlay ? (
        <p className="duel-half__lock-msg">Espera un momento…</p>
      ) : (
        <AnswerChoices
          choices={state.question.choices}
          onSelect={handleSelect}
          disabled={disabled}
          correctValue={isRoundOver ? state.question.a * state.question.b : undefined}
          selectedValue={null}
        />
      )}
    </div>
  )
}
