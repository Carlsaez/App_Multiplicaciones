import { describe, expect, it } from 'vitest'
import { RACE_TRACK_LENGTH, initRace, raceReducer, type RaceState } from './race'

const TABLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

describe('raceReducer', () => {
  it('advances the player by one step on a correct answer', () => {
    const state = initRace('normal', TABLES)
    const correctValue = state.question.a * state.question.b
    const next = raceReducer(state, { type: 'answer', value: correctValue })
    expect(next.playerPos).toBe(1)
    expect(next.status).toBe('answered')
  })

  it('does not move the player back on a wrong answer, but still records it', () => {
    const state = initRace('normal', TABLES)
    const correctValue = state.question.a * state.question.b
    const next = raceReducer(state, { type: 'answer', value: correctValue + 1 })
    expect(next.playerPos).toBe(0)
    expect(next.status).toBe('answered')
    expect(next.wrongCount).toBe(1)
  })

  it('finishes with the player as winner once they reach the end of the track', () => {
    let state: RaceState = initRace('normal', TABLES)
    for (let i = 0; i < RACE_TRACK_LENGTH; i++) {
      const correctValue = state.question.a * state.question.b
      state = raceReducer(state, { type: 'answer', value: correctValue })
      if (state.status === 'answered') state = raceReducer(state, { type: 'advance' })
    }
    expect(state.status).toBe('finished')
    expect(state.winner).toBe('player')
    expect(state.playerPos).toBe(RACE_TRACK_LENGTH)
  })

  it('finishes with numi as winner once numi-step reaches the end of the track', () => {
    let state: RaceState = initRace('normal', TABLES)
    for (let i = 0; i < RACE_TRACK_LENGTH; i++) {
      state = raceReducer(state, { type: 'numi-step' })
    }
    expect(state.status).toBe('finished')
    expect(state.winner).toBe('numi')
  })

  it('ignores every action once the race is finished', () => {
    let state: RaceState = initRace('normal', TABLES)
    for (let i = 0; i < RACE_TRACK_LENGTH; i++) {
      state = raceReducer(state, { type: 'numi-step' })
    }
    const finished = state
    expect(raceReducer(finished, { type: 'numi-step' })).toBe(finished)
    expect(raceReducer(finished, { type: 'answer', value: 1 })).toBe(finished)
    expect(raceReducer(finished, { type: 'advance' })).toBe(finished)
  })
})
