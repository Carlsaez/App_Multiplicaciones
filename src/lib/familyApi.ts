import type { Session } from './activity'

export class FamilyError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function request<T = void>(action: string, payload: Record<string, unknown>, keepalive = false): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20000)
  try {
    const response = await fetch('/api/family', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      signal: controller.signal,
      keepalive,
      body: JSON.stringify({ action, ...payload }),
    })
    const body = await response.json()
    if (!response.ok) {
      const messages: Record<number, string> = {
        401: action === 'login' ? 'PIN incorrecto. Inténtalo de nuevo.' : 'La sesión ha caducado. Vuelve a entrar.',
        429: `Demasiados intentos. Espera ${Math.ceil(body.retryAfter / 60) || 15} min para volver a entrar.`,
        409: 'Ya hay diez dispositivos vinculados.',
      }
      throw new FamilyError(
        response.status,
        messages[response.status] || 'No se ha podido completar la operación. Vuelve a intentarlo.',
      )
    }
    return body
  } catch (error) {
    if (error instanceof FamilyError) throw error
    throw new FamilyError(0, 'No se ha podido conectar. Comprueba tu conexión e inténtalo de nuevo.')
  } finally {
    clearTimeout(timer)
  }
}

export interface Snapshot {
  history: Session[]
  revision: number
  updated: number
  devices: number
  count: number
}

export async function readCloud(token: string, previous?: Snapshot): Promise<Snapshot> {
  const first = await request<Snapshot>('read', { token, revision: previous?.revision })
  if (!first.history && previous) return { ...first, history: previous.history }
  while (first.history.length < first.count) {
    const next = await request<Snapshot>('read', { token, offset: first.history.length })
    if (next.revision !== first.revision || !next.history.length)
      throw new FamilyError(409, 'El historial ha cambiado. Actualizando…')
    first.history.push(...next.history)
  }
  return first
}
