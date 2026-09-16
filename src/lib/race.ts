import { generateRandomQuestion, generateRandomQuestionAvoiding, type Question } from './questions'
import type { RaceDifficulty } from './storage'

export const RACE_TRACK_LENGTH = 10

/** Cuánto tarda Numi en avanzar un tramo, según la dificultad elegida. */
export const NUMI_STEP_MS: Record<RaceDifficulty, number> = {
  easy: 6000,
  normal: 4000,
  hard: 2800,
}

export interface RaceState {
  difficulty: RaceDifficulty
  tables: number[]
  question: Question
  playerPos: number
  numiPos: number
  correctCount: number
  wrongCount: number
  selected: number | null
  /**
   * Se incrementa en cada respuesta, acierto o fallo. Sirve para que el
   * componente reaccione a "se acaba de responder" aunque esa respuesta
   * termine la carrera en el mismo paso (y por tanto `status` ya no pase
   * por 'answered').
   */
  answerId: number
  status: 'playing' | 'answered' | 'finished'
  winner: 'player' | 'numi' | null
}

export type RaceAction =
  | { type: 'answer'; value: number }
  | { type: 'advance' }
  | { type: 'numi-step' }
  | { type: 'restart'; difficulty: RaceDifficulty; tables: number[] }

export function initRace(difficulty: RaceDifficulty, tables: number[]): RaceState {
  return {
    difficulty,
    tables,
    question: generateRandomQuestion(tables),
    playerPos: 0,
    numiPos: 0,
    correctCount: 0,
    wrongCount: 0,
    selected: null,
    answerId: 0,
    status: 'playing',
    winner: null,
  }
}

export function raceReducer(state: RaceState, action: RaceAction): RaceState {
  switch (action.type) {
    case 'answer': {
      if (state.status !== 'playing') return state
      const isCorrect = action.value === state.question.a * state.question.b
      const playerPos = isCorrect ? state.playerPos + 1 : state.playerPos
      // Un acierto que llega a la meta termina la carrera al instante: si
      // Numi también llegara "a la vez", gana quien lo haga primero en
      // llegar al reductor, y cualquier acción posterior se ignora porque
      // `status` ya es 'finished'.
      const won = isCorrect && playerPos >= RACE_TRACK_LENGTH
      return {
        ...state,
        selected: action.value,
        answerId: state.answerId + 1,
        playerPos,
        correctCount: state.correctCount + (isCorrect ? 1 : 0),
        wrongCount: state.wrongCount + (isCorrect ? 0 : 1),
        status: won ? 'finished' : 'answered',
        winner: won ? 'player' : state.winner,
      }
    }
    case 'advance': {
      if (state.status !== 'answered') return state
      return { ...state, status: 'playing', selected: null, question: generateRandomQuestionAvoiding(state.tables, state.question) }
    }
    case 'numi-step': {
      if (state.status === 'finished') return state
      const numiPos = state.numiPos + 1
      const won = numiPos >= RACE_TRACK_LENGTH
      return { ...state, numiPos, status: won ? 'finished' : state.status, winner: won ? 'numi' : state.winner }
    }
    case 'restart':
      return initRace(action.difficulty, action.tables)
  }
}
