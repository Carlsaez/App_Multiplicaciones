import { Coach } from '../components/Coach'
import { RoundContext } from '../hooks/round'
import { useContext, useEffect, useMemo, useReducer, useRef, useState, type CSSProperties } from 'react'
import { Mascot, type MascotMood } from '../components/Mascot'
import { BigButton } from '../components/BigButton'
import { AnswerChoices } from '../components/AnswerChoices'
import { Results } from './Results'
import { NUMI_STEP_MS, RACE_TRACK_LENGTH, initRace, raceReducer } from '../lib/race'
import { playCorrect, playIfEnabled, playStar, playTimeUp, playWrong } from '../lib/sound'
import { eligibleTables } from '../lib/scoring'
import type { ProgressState, RaceDifficulty } from '../lib/storage'

interface RaceProps {
  progress: ProgressState
  soundOn: boolean
  onRecordAnswer: (a: number, b: number, correct: boolean, response?: string) => void
  onWin: (difficulty: RaceDifficulty) => void
  onExit: () => void
}

export function Race({ progress, soundOn, onRecordAnswer, onWin, onExit }: RaceProps) {
  const tables = useMemo(() => eligibleTables(progress.tableStars), [progress.tableStars])
  const { abandon } = useContext(RoundContext)
  const [difficulty, setDifficulty] = useState<RaceDifficulty | null>(null)

  if (!difficulty) {
    return (
      <div className="screen race-screen">
        <button className="icon-button back-button" onClick={onExit} aria-label="Salir">
          ←
        </button>
        <Mascot mood="excited" message="¿A qué velocidad corro?" />
        <h1 className="screen-title">Carrera contra Numi</h1>
        <p className="screen-subtitle">Cada acierto te hace avanzar. El primero en llegar a la meta gana.</p>
        <div className="difficulty-buttons">
          <BigButton variant="ghost" onClick={() => setDifficulty('easy')}>
            🐢 Fácil
          </BigButton>
          <BigButton variant="primary" onClick={() => setDifficulty('normal')}>
            🙂 Normal
          </BigButton>
          <BigButton variant="accent" onClick={() => setDifficulty('hard')}>
            ⚡ Difícil
          </BigButton>
        </div>
      </div>
    )
  }

  return (
    <RaceGame
      difficulty={difficulty}
      tables={tables}
      soundOn={soundOn}
      onRecordAnswer={onRecordAnswer}
      onWin={onWin}
      onExit={onExit}
      onChangeDifficulty={() => {
        abandon()
        setDifficulty(null)
      }}
    />
  )
}

interface RaceGameProps {
  difficulty: RaceDifficulty
  tables: number[]
  soundOn: boolean
  onRecordAnswer: (a: number, b: number, correct: boolean, response?: string) => void
  onWin: (difficulty: RaceDifficulty) => void
  onExit: () => void
  onChangeDifficulty: () => void
}

function runnerStyle(pos: number): CSSProperties {
  return { left: `calc(${pos / RACE_TRACK_LENGTH} * (100% - 44px))` }
}

function RaceGame({ difficulty, tables, soundOn, onRecordAnswer, onWin, onExit, onChangeDifficulty }: RaceGameProps) {
  const [state, dispatch] = useReducer(raceReducer, { difficulty, tables }, (init) => initRace(init.difficulty, init.tables))
  const [mascotMood, setMascotMood] = useState<MascotMood>('happy')
  const [startedAt, setStartedAt] = useState(() => Date.now())
  const reportedRef = useRef(false)
  const pause = useRef(0)
  const nextStep = useRef(NUMI_STEP_MS[difficulty])

  const isFinished = state.status === 'finished'
  const helping = state.status === 'answered' && state.selected !== state.question.a * state.question.b

  // Numi avanza a ritmo constante mientras la carrera siga en marcha: el
  // intervalo no debe reiniciarse cada vez que el estado pasa de "playing" a
  // "answered" y viceversa, o el jugador podría frenarla respondiendo rápido.
  useEffect(() => {
    if (isFinished || helping) return
    const period = NUMI_STEP_MS[difficulty]
    let deadline = Date.now() + nextStep.current
    const tick = () => {
      dispatch({ type: 'numi-step' })
      deadline = Date.now() + period
      id = setTimeout(tick, period)
    }
    let id = setTimeout(tick, nextStep.current)
    return () => {
      clearTimeout(id)
      nextStep.current = Math.max(0, deadline - Date.now())
    }
  }, [isFinished, helping, difficulty])

  useEffect(() => {
    if (state.answerId === 0) return
    const { question, selected, status, winner } = state
    const isCorrect = selected === question.a * question.b
    if (!isCorrect) pause.current = Date.now()
    onRecordAnswer(question.a, question.b, isCorrect, String(selected))
    setMascotMood(isCorrect ? 'excited' : 'sad')

    // Si esta misma respuesta ya ha ganado la carrera, el sonido de victoria
    // lo pone el otro efecto; no hace falta duplicarlo con el de acierto.
    const justWonHere = status === 'finished' && winner === 'player'
    if (!justWonHere) playIfEnabled(soundOn, isCorrect ? playCorrect : playWrong)

    if (status === 'answered' && isCorrect) {
      const id = setTimeout(() => dispatch({ type: 'advance' }), 500)
      return () => clearTimeout(id)
    }
    // Solo queremos reaccionar cuando se registra una respuesta nueva.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.answerId])

  useEffect(() => {
    if (state.status === 'finished' && !reportedRef.current) {
      reportedRef.current = true
      if (state.winner === 'player') {
        onWin(difficulty)
        playIfEnabled(soundOn, playStar)
      } else {
        playIfEnabled(soundOn, playTimeUp)
      }
    }
  }, [state.status, state.winner, difficulty, onWin, soundOn])

  const restart = () => {
    reportedRef.current = false
    setMascotMood('happy')
    nextStep.current = NUMI_STEP_MS[difficulty]
    setStartedAt(Date.now())
    dispatch({ type: 'restart', difficulty, tables })
  }

  if (state.status === 'finished') {
    const elapsed = Math.round((Date.now() - startedAt) / 1000)
    const playerWon = state.winner === 'player'
    return (
      <Results
        title={playerWon ? '¡Has ganado a Numi!' : 'Numi ha llegado primero'}
        celebrate={playerWon}
        correctCount={state.correctCount}
        totalCount={state.correctCount + state.wrongCount}
        scoreLabel={`${RACE_TRACK_LENGTH} tramos en ${elapsed} s · ${state.wrongCount} ${state.wrongCount === 1 ? 'fallo' : 'fallos'}`}
        onPlayAgain={restart}
        onExit={onExit}
        playAgainLabel="Otra carrera"
      />
    )
  }

  return (
    <div className="screen race-screen">
      <button className="icon-button back-button" onClick={onExit} aria-label="Salir">
        ←
      </button>
      <Mascot mood={mascotMood} />
      <div className="race-track">
        <div className="race-lane-row">
          <span className="race-lane__label">Tú</span>
          <div className="race-lane">
            <span className="race-runner" style={runnerStyle(state.playerPos)}>
              🧒
            </span>
          </div>
          <span className="race-finish">🏁</span>
        </div>
        <div className="race-lane-row">
          <span className="race-lane__label">Numi</span>
          <div className="race-lane">
            <span className="race-runner" style={runnerStyle(state.numiPos)}>
              <img src="/art/numi.svg" width="38" alt="" />
            </span>
          </div>
          <span className="race-finish">🏁</span>
        </div>
      </div>
      <div className="question-display">
        <span>{state.question.display[0]}</span>
        <span className="question-display__times">×</span>
        <span>{state.question.display[1]}</span>
      </div>
      {helping && (
        <Coach
          a={state.question.display[0]}
          b={state.question.display[1]}
          choice={state.selected!}
          onDone={() => {
            setStartedAt(startedAt + Date.now() - pause.current)
            dispatch({ type: 'advance' })
          }}
        />
      )}
      <AnswerChoices
        choices={state.question.choices}
        onSelect={(value) => dispatch({ type: 'answer', value })}
        disabled={state.status !== 'playing'}
        correctValue={state.status === 'answered' ? state.question.a * state.question.b : undefined}
        selectedValue={state.selected}
      />
      <BigButton variant="ghost" onClick={onChangeDifficulty}>
        Cambiar velocidad
      </BigButton>
    </div>
  )
}
