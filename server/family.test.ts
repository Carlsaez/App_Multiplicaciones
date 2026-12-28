import { describe, expect, it } from 'vitest'
import { handleFamily, hashPin, initialState } from './family.js'
import { marker, pendingSessions } from '../src/lib/sessions.js'
import type { Session } from '../src/lib/activity.js'

const now = Date.now()
const hash = hashPin('7358')
const game: Session = { game: 'practice', table: 5, finished: false, attempts: [{ at: now, a: 5, b: 3, correct: true }] }
const done = {
  ...game,
  finished: true,
  attempts: [...game.attempts, { at: now + 1, a: 5, b: 6, correct: false, response: '25' }],
}

function fixture() {
  const state = initialState(hash)
  const login = () => handleFamily(state, { action: 'login', pin: '7358' }, now).body.token
  const parent = login()
  const device = handleFamily(state, { action: 'pair', token: parent }, now).body.device
  const upload = (...history: Session[]) => handleFamily(state, { action: 'upload', token: device, history }, now)
  return { state, login, parent, device, upload }
}

describe('family sync', () => {
  it('only a parent can read history, pair, change the PIN or delete data', () => {
    const { state, device, parent, upload } = fixture()
    expect(upload(game).status).toBe(200)
    for (const token of [null, device, 'x'.repeat(64)]) {
      for (const action of ['read', 'pair', 'unpair', 'clear', 'changePin', 'logout']) {
        expect(handleFamily(state, { action, token, pin: '123456' }, now)).toMatchObject({ status: 401, body: {} })
      }
    }
    expect(handleFamily(state, { action: 'upload', token: parent, history: [done] }, now).status).toBe(401)
    const result = handleFamily(state, { action: 'read', token: parent }, now)
    expect(result.body.history).toEqual([game])
    expect(result.body).not.toHaveProperty('pinHash')
    expect(JSON.stringify(state)).not.toContain(device)
    expect(JSON.stringify(state)).not.toContain(parent)
  })

  it('rate limits wrong PINs even across requests, then unlocks after 15 min', () => {
    const state = initialState(hash)
    for (let i = 0; i < 4; i++) expect(handleFamily(state, { action: 'login', pin: '0000' }, now).status).toBe(401)
    expect(handleFamily(state, { action: 'login', pin: '0000' }, now).status).toBe(429)
    expect(handleFamily(state, { action: 'login', pin: '7358' }, now + 50000).status).toBe(429)
    expect(handleFamily(state, { action: 'login', pin: '7358' }, now + 900001).status).toBe(200)
  })

  it('expires and revokes sessions without stopping the iPad uploads', () => {
    const { state, parent, login, upload } = fixture()
    expect(handleFamily(state, { action: 'read', token: parent }, now + 900001).status).toBe(401)
    handleFamily(state, { action: 'logout', token: parent }, now)
    expect(handleFamily(state, { action: 'read', token: parent }, now).status).toBe(401)
    const other = login()
    expect(handleFamily(state, { action: 'changePin', token: login(), pin: '032174' }, now).status).toBe(200)
    expect(handleFamily(state, { action: 'read', token: other }, now).status).toBe(401)
    expect(login()).toBeUndefined()
    expect(handleFamily(state, { action: 'login', pin: '032174' }, now).status).toBe(200)
    expect(upload(game).status).toBe(200)
  })

  it('imports old history, merges unfinished sessions and ignores duplicates and stale requests', () => {
    const { state, upload, login } = fixture()
    const another = { ...game, id: crypto.randomUUID() }
    upload(game)
    expect(upload(game).write).toBe(false)
    expect(upload({ ...game, attempts: [{ ...game.attempts[0], correct: false }, ...game.attempts] }).write).toBe(false)
    upload(done, another)
    expect(upload(game).write).toBe(false)
    expect(state.history).toEqual([done, another])
    const token = login()
    const phone = handleFamily(state, { action: 'read', token }, now)
    expect(phone.body.history).toEqual([done, another])
    expect(handleFamily(state, { action: 'read', token, revision: state.revision }, now).body.history).toBeUndefined()
    expect(pendingSessions([another, done], marker(game))).toEqual([another, done])
    expect(pendingSessions([another, done], marker(done))).toEqual([another])
    expect(pendingSessions([another, done], marker(another))).toEqual([])
  })

  it('rejects invalid batches and keeps private client fields out', () => {
    const { upload, state } = fixture()
    expect(upload(game, { ...game, attempts: [] }).status).toBe(400)
    expect(state.history).toHaveLength(0)
    expect(upload({ ...game, attempts: [{ ...game.attempts[0], a: 12 }] }).status).toBe(400)
    const extra = { ...game, childName: 'Private' }
    upload(extra)
    expect(state.history[0]).not.toHaveProperty('childName')
  })

  it('revokes devices on unlink and clear to prevent reimporting old data', () => {
    const { state, device, parent, upload } = fixture()
    upload(game)
    handleFamily(state, { action: 'unpair', token: parent, device }, now)
    expect(upload(done).status).toBe(401)
    expect(state.history).toHaveLength(1)
    handleFamily(state, { action: 'pair', token: parent }, now)
    handleFamily(state, { action: 'clear', token: parent }, now)
    expect(state.history).toHaveLength(0)
    expect(state.devices).toHaveLength(0)
  })
})

it('syncs the new adventures alongside previous sessions', () => {
  const { state, parent, upload } = fixture()
  const adventures = (['dragons', 'garden', 'pixels'] as const).map((game) => ({ ...done, game, id: crypto.randomUUID() }))
  expect(upload(...adventures, game).status).toBe(200)
  const result = handleFamily(state, { action: 'read', token: parent }, now)
  expect(result.body.history).toHaveLength(4)
  expect(result.body.history).toEqual(expect.arrayContaining(adventures))
})

it('syncs complete exams once and rejects incomplete or inconsistent marks', () => {
  const { upload, state } = fixture()
  const attempts = Array.from({ length: 9 }, (_, i) => ({
    at: now, a: 2, b: i + 2, correct: true, response: String(2 * (i + 2)),
  }))
  const exam: Session = { game: 'exam', table: 2, attempts, finished: true, seconds: 30 }
  expect(upload({ ...exam, attempts: attempts.slice(1) }).status).toBe(400)
  expect(upload({ ...exam, attempts: attempts.map(a => ({ ...a, correct: false })) }).status).toBe(400)
  expect(upload(exam).status).toBe(200)
  expect(upload(exam).status).toBe(200)
  expect(state.history).toEqual([exam])
})
