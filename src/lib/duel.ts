import { generateRandomQuestion, generateRandomQuestionAvoiding, type Question } from './questions'

export const DUEL_TARGET_POINTS = 7
export const DUEL_MAX_ROUNDS = 10
export const DUEL_LOCK_MS = 3000

/** 0 = mitad de abajo de la pantalla, 1 = mitad de arriba (girada). */
export type Player = 0 | 1

export interface DuelState {
  tables: number[]
  question: Question
  round: number
  scores: [number, number]
  locked: [boolean, boolean]
  roundWinner: Player | null
  status: 'playing' | 'round-over' | 'finished'
}

export type DuelAction =
  | { type: 'answer'; player: Player; value: number }
  | { type: 'unlock'; player: Player }
  | { type: 'next' }
  | { type: 'restart'; tables: number[] }

export function initDuel(tables: number[]): DuelState {
  return {
    tables,
    question: generateRandomQuestion(tables),
    round: 1,
    scores: [0, 0],
    locked: [false, false],
    roundWinner: null,
    status: 'playing',
  }
}

/** Quién va ganando por puntos, o 'tie' si van iguales. */
export function duelWinner(scores: readonly [number, number]): Player | 'tie' {
  if (scores[0] === scores[1]) return 'tie'
  return scores[0] > scores[1] ? 0 : 1
}

export function duelReducer(state: DuelState, action: DuelAction): DuelState {
  switch (action.type) {
    case 'answer': {
      if (state.status !== 'playing' || state.locked[action.player]) return state
      const isCorrect = action.value === state.question.a * state.question.b

      if (isCorrect) {
        const scores: [number, number] = [...state.scores]
        scores[action.player] += 1
        return { ...state, scores, roundWinner: action.player, status: 'round-over' }
      }

      const locked: [boolean, boolean] = [...state.locked]
      locked[action.player] = true
      const bothLocked = locked[0] && locked[1]
      // Si fallan los dos, la ronda se cierra sin que nadie sume punto.
      return { ...state, locked, status: bothLocked ? 'round-over' : 'playing' }
    }
    case 'unlock': {
      if (state.status !== 'playing' || !state.locked[action.player]) return state
      const locked: [boolean, boolean] = [...state.locked]
      locked[action.player] = false
      return { ...state, locked }
    }
    case 'next': {
      if (state.status !== 'round-over') return state
      const reachedTarget = state.scores[0] >= DUEL_TARGET_POINTS || state.scores[1] >= DUEL_TARGET_POINTS
      const reachedMaxRounds = state.round >= DUEL_MAX_ROUNDS
      if (reachedTarget || reachedMaxRounds) {
        return { ...state, status: 'finished' }
      }
      return {
        ...state,
        round: state.round + 1,
        question: generateRandomQuestionAvoiding(state.tables, state.question),
        locked: [false, false],
        roundWinner: null,
        status: 'playing',
      }
    }
    case 'restart':
      return initDuel(action.tables)
  }
}
