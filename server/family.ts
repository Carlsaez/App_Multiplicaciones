import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { gameNames, individual, type Session, type Attempt } from '../src/lib/activity.js'
import { mergeSessions } from '../src/lib/sessions.js'

export interface FamilyState {
  pinHash: string
  failures: number
  until: number
  parents: { digest: string; expires: number }[]
  devices: string[]
  history: Session[]
  revision: number
  updated: number
}

export function initialState(pinHash: string): FamilyState {
  return { pinHash, failures: 0, until: 0, parents: [], devices: [], history: [], revision: 0, updated: 0 }
}

export function hashPin(pin: string, salt = randomBytes(16).toString('hex')) {
  return salt + ':' + scryptSync(pin, salt, 32).toString('hex')
}

const newToken = () => randomBytes(32).toString('hex')
const digest = (token: string) => createHash('sha256').update(token).digest('hex')
const validToken = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
const validPin = (value: unknown): value is string => typeof value === 'string' && /^\d{4,8}$/.test(value)
const factor = (n: unknown) => Number.isInteger(n) && Number(n) >= 1 && Number(n) <= 10

function checkSession(session: Session, now: number): Session | null {
  if (!session || typeof session.game !== 'string' || !Object.hasOwn(gameNames, session.game)) return null
  const { id, game, table, attempts, finished } = session
  if (id !== undefined && (typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id))) return null
  if (table !== undefined && table !== 'mix' && !factor(table)) return null
  if (typeof finished !== 'boolean' || !Array.isArray(attempts) || !attempts.length || attempts.length > 2000) return null
  const clean: Attempt[] = []
  for (const entry of attempts) {
    if (!entry) return null
    const { at, a, b, correct, response } = entry
    if (!Number.isSafeInteger(at) || at <= 0 || at > now + 86400000 || typeof correct !== 'boolean') return null
    if (individual(game) ? !factor(a) || !factor(b) : a !== 0 || b !== 0) return null
    if (response !== undefined && (typeof response !== 'string' || response.length > 40)) return null
    clean.push({ at, a, b, correct, response })
  }
  if (game === 'exam') {
    const { seconds } = session
    if (!finished || typeof seconds !== 'number' || !Number.isSafeInteger(seconds) || seconds < 0) return null
    if (clean.some(({ a, b, correct, response }) => a < 2 || b < 2 || !response || !/^[0-9]{1,3}$/.test(response) || correct !== (Number(response) === a * b))) return null
    const tables = new Set(clean.map(item => item.a))
    const pairs = new Set(clean.map(item => item.a * 100 + item.b))
    if (pairs.size !== clean.length || pairs.size !== tables.size * 9) return null
    return { id, game, table, attempts: clean, finished, seconds }
  }
  return { id, game, table, attempts: clean, finished }
}

type RequestBody = Record<string, unknown>
type Result = { status: number; body: Record<string, unknown>; write: boolean }
function result(status: number, body: Record<string, unknown> = {}, write = false): Result {
  return { status, body, write }
}

// Solo se publica la respuesta después de confirmar la escritura condicional.
// En caso de conflicto, la petición se evalúa de nuevo sobre la última versión.
export function handleFamily(state: FamilyState, input: RequestBody, now = Date.now()): Result {
  const { action, token, pin } = input
  if (action === 'login') {
    if (!validPin(pin)) return result(400)
    if (state.until > now && state.failures >= 5) return result(429, { retryAfter: Math.ceil((state.until - now) / 1000) })
    if (state.until <= now) {
      state.failures = 0
      state.until = now + 15 * 60_000
    }
    const candidate = hashPin(pin, state.pinHash.split(':')[0])
    if (!timingSafeEqual(Buffer.from(state.pinHash), Buffer.from(candidate))) {
      state.failures++
      if (state.failures >= 5) {
        state.until = now + 15 * 60_000
        return result(429, { retryAfter: 900 }, true)
      }
      return result(401, {}, true)
    }
    state.failures = 0
    state.until = 0
    const parent = newToken()
    const expires = now + 15 * 60_000
    state.parents = [...state.parents.filter((p) => p.expires > now).slice(-5), { digest: digest(parent), expires }]
    return result(200, { token: parent, expires }, true)
  }

  if (!validToken(token)) return result(401)
  const key = digest(token)
  if (action === 'upload') {
    if (!state.devices.includes(key)) return result(401)
    if (!Array.isArray(input.history) || !input.history.length || input.history.length > 100) return result(400)
    const batch: Session[] = []
    for (const item of input.history) {
      const session = checkSession(item, now)
      if (!session) return result(400)
      batch.push(session)
    }
    const merged = mergeSessions(state.history, batch)
    if (merged === state.history) return result(200)
    state.history = merged
    state.updated = now
    state.revision++
    return result(200, {}, true)
  }

  if (!state.parents.some((p) => p.digest === key && p.expires > now)) return result(401)
  switch (action) {
    case 'read': {
      const offset = Number.isSafeInteger(input.offset) && Number(input.offset) > 0 ? Number(input.offset) : 0
      const { revision, history, updated } = state
      const page = []
      let size = 0
      if (revision !== input.revision) {
        for (let i = offset; i < history.length && size < 1500000; i++) {
          page.push(history[i])
          size += JSON.stringify(history[i]).length
        }
      }
      return result(200, {
        revision,
        updated,
        count: history.length,
        devices: state.devices.length,
        history: revision === input.revision ? undefined : page,
      })
    }
    case 'pair': {
      if (state.devices.length >= 10) return result(409)
      const device = newToken()
      state.devices.push(digest(device))
      return result(200, { device }, true)
    }
    case 'unpair': {
      if (!validToken(input.device)) return result(400)
      state.devices = state.devices.filter((d) => d !== digest(input.device as string))
      return result(200, {}, true)
    }
    case 'changePin':
      if (!validPin(pin)) return result(400)
      state.pinHash = hashPin(pin)
      state.parents = []
      state.failures = state.until = 0
      return result(200, {}, true)
    case 'logout':
      state.parents = state.parents.filter((p) => p.digest !== key)
      return result(200, {}, true)
    case 'clear':
      state.history = []
      state.devices = []
      state.revision++
      state.updated = 0
      return result(200, {}, true)
    default:
      return result(400)
  }
}
