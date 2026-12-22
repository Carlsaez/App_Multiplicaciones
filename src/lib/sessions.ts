import type { Session } from './activity.js'

// Las partidas guardadas antes de la sincronización no tenían identificador.
export function sessionKey(s: Session) {
  return s.id ?? s.game + '-' + s.attempts[0].at
}

export function marker(s?: Session) {
  return s ? [sessionKey(s), s.attempts.length, s.finished].join(':') : ''
}

export function pendingSessions(history: Session[], sent: string) {
  if (!sent) return history
  const key = sent.split(':')[0]
  const pos = history.findIndex((s) => sessionKey(s) === key)
  return pos < 0 ? history : history.slice(0, marker(history[pos]) === sent ? pos : pos + 1)
}

// Un reintento de red o una pestaña antigua nunca debe acortar una partida.
export function mergeSessions(saved: Session[], incoming: Session[]) {
  const sessions = new Map(saved.map((s) => [sessionKey(s), s]))
  let changed = false
  for (const session of incoming) {
    const key = sessionKey(session)
    const old = sessions.get(key)
    if (old) {
      if (old.finished || old.game !== session.game || old.table !== session.table) continue
      if (old.attempts.length > session.attempts.length || (old.attempts.length === session.attempts.length && !session.finished))
        continue
      if (
        !old.attempts.every((a, i) => {
          const b = session.attempts[i]
          return a.at === b.at && a.a === b.a && a.b === b.b && a.correct === b.correct && a.response === b.response
        })
      )
        continue
    }
    sessions.set(key, session)
    changed = true
  }
  return changed ? [...sessions.values()].sort((a, b) => b.attempts[0].at - a.attempts[0].at) : saved
}
