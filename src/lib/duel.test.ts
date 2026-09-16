import { describe, expect, it } from 'vitest'
import { DUEL_MAX_ROUNDS, DUEL_TARGET_POINTS, duelReducer, duelWinner, initDuel, type DuelState } from './duel'

const TABLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

describe('duelReducer', () => {
  it('awards a point and closes the round on a correct answer', () => {
    const state = initDuel(TABLES)
    const correctValue = state.question.a * state.question.b
    const next = duelReducer(state, { type: 'answer', player: 0, value: correctValue })
    expect(next.scores).toEqual([1, 0])
    expect(next.roundWinner).toBe(0)
    expect(next.status).toBe('round-over')
  })

  it('locks the player who answers incorrectly, without closing the round', () => {
    const state = initDuel(TABLES)
    const correctValue = state.question.a * state.question.b
    const next = duelReducer(state, { type: 'answer', player: 0, value: correctValue + 1 })
    expect(next.locked).toEqual([true, false])
    expect(next.status).toBe('playing')
  })

  it('closes the round without a winner when both players fail', () => {
    const state = initDuel(TABLES)
    const correctValue = state.question.a * state.question.b
    let next = duelReducer(state, { type: 'answer', player: 0, value: correctValue + 1 })
    next = duelReducer(next, { type: 'answer', player: 1, value: correctValue + 2 })
    expect(next.status).toBe('round-over')
    expect(next.roundWinner).toBeNull()
  })

  it('ignores answers from a locked player', () => {
    const state = initDuel(TABLES)
    const correctValue = state.question.a * state.question.b
    const locked = duelReducer(state, { type: 'answer', player: 0, value: correctValue + 1 })
    const retried = duelReducer(locked, { type: 'answer', player: 0, value: correctValue })
    expect(retried).toBe(locked)
  })

  it('lets a locked player answer again after unlock', () => {
    const state = initDuel(TABLES)
    const correctValue = state.question.a * state.question.b
    const locked = duelReducer(state, { type: 'answer', player: 0, value: correctValue + 1 })
    const unlocked = duelReducer(locked, { type: 'unlock', player: 0 })
    expect(unlocked.locked).toEqual([false, false])
    const scored = duelReducer(unlocked, { type: 'answer', player: 0, value: correctValue })
    expect(scored.scores).toEqual([1, 0])
  })

  it('finishes the match once a player reaches the target score', () => {
    let state: DuelState = initDuel(TABLES)
    for (let i = 0; i < DUEL_TARGET_POINTS; i++) {
      const correctValue = state.question.a * state.question.b
      state = duelReducer(state, { type: 'answer', player: 0, value: correctValue })
      state = duelReducer(state, { type: 'next' })
    }
    expect(state.scores[0]).toBe(DUEL_TARGET_POINTS)
    expect(state.status).toBe('finished')
  })

  it('finishes after the maximum number of rounds even without a clear winner', () => {
    let state: DuelState = initDuel(TABLES)
    for (let round = 0; round < DUEL_MAX_ROUNDS; round++) {
      const correctValue = state.question.a * state.question.b
      // Alternamos quién acierta para que nadie llegue a 7 antes de agotar
      // las rondas disponibles (quedarían 5 puntos cada uno).
      const player = round % 2 === 0 ? 0 : 1
      state = duelReducer(state, { type: 'answer', player, value: correctValue })
      state = duelReducer(state, { type: 'next' })
    }
    expect(state.status).toBe('finished')
    expect(state.scores[0] + state.scores[1]).toBe(DUEL_MAX_ROUNDS)
  })

  it('ignores every action once the match is finished', () => {
    let state: DuelState = initDuel(TABLES)
    for (let i = 0; i < DUEL_TARGET_POINTS; i++) {
      const correctValue = state.question.a * state.question.b
      state = duelReducer(state, { type: 'answer', player: 0, value: correctValue })
      state = duelReducer(state, { type: 'next' })
    }
    const finished = state
    expect(duelReducer(finished, { type: 'next' })).toBe(finished)
    expect(duelReducer(finished, { type: 'answer', player: 1, value: 1 })).toBe(finished)
    expect(duelReducer(finished, { type: 'unlock', player: 0 })).toBe(finished)
  })
})

describe('duelWinner', () => {
  it('picks the player with the higher score', () => {
    expect(duelWinner([5, 3])).toBe(0)
    expect(duelWinner([2, 6])).toBe(1)
  })

  it('reports a tie when both scores are equal', () => {
    expect(duelWinner([4, 4])).toBe('tie')
  })
})
