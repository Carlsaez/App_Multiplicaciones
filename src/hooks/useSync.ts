import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import type { Session } from '../lib/activity'
import { FamilyError, request } from '../lib/familyApi'
import { marker, pendingSessions } from '../lib/sessions'

const DEVICE = 'tablas-magicas:upload'
const SENT = 'tablas-magicas:sent'
function stored(key: string) {
  try {
    return localStorage.getItem(key) || ''
  } catch {
    return ''
  }
}

export function useSync(history: Session[]) {
  const [device, setDevice] = useState(() => stored(DEVICE))
  const [sent, setSent] = useState(() => stored(SENT))
  const [failed, setFailed] = useState(false)
  const [revoked, setRevoked] = useState(false)
  const [sending, setSending] = useState(false)
  const busy = useRef(false)
  const pending = Boolean(device && history.length && marker(history[0]) !== sent)

  const saveDevice = useCallback((key: string) => {
    localStorage.removeItem(SENT)
    if (key) localStorage.setItem(DEVICE, key)
    else localStorage.removeItem(DEVICE)
    setDevice(key)
    setSent('')
    setFailed(false)
    setRevoked(false)
  }, [])

  const pair = async (token: string) => {
    const { device: key } = await request<{ device: string }>('pair', { token })
    try {
      saveDevice(key)
    } catch {
      await request('unpair', { token, device: key })
      throw new Error('Permite el almacenamiento en este navegador para vincularlo.')
    }
  }

  const unpair = async (token: string) => {
    await request('unpair', { token, device })
    saveDevice('')
  }

  const upload = useCallback(
    async (leaving = false) => {
      if (!pending || busy.current || device !== stored(DEVICE)) return
      busy.current = true
      setSending(true)
      try {
        // De más antigua a más nueva. Tras una interrupción retomamos el último lote confirmado.
        const queue = pendingSessions(history, sent).slice().reverse()
        for (let i = 0; i < queue.length; i += 50) {
          const batch = queue.slice(i, i + 50)
          await request('upload', { token: device, history: batch }, leaving)
          if (stored(DEVICE) !== device) return
          const cursor = marker(batch.at(-1))
          localStorage.setItem(SENT, cursor)
          setSent(cursor)
        }
        setFailed(false)
      } catch (e) {
        if (e instanceof FamilyError && e.status === 401 && stored(DEVICE) === device) {
          saveDevice('')
          setRevoked(true)
        } else setFailed(true)
      } finally {
        busy.current = false
        setSending(false)
      }
    },
    [device, pending, history, sent, saveDevice],
  )

  const flush = useEffectEvent((leaving = false) => {
    void upload(leaving)
  })
  const finished = history[0]?.finished
  useEffect(() => {
    if (!pending || sending) return
    const send = () => flush()
    const leave = () => {
      if (document.hidden) flush(true)
    }
    const timer = setTimeout(send, failed ? 25000 : finished || !sent ? 200 : 4500)
    window.addEventListener('online', send)
    document.addEventListener('visibilitychange', leave)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('online', send)
      document.removeEventListener('visibilitychange', leave)
    }
  }, [pending, sending, failed, finished, sent])

  return {
    linked: Boolean(device),
    failed,
    revoked,
    pending,
    sending,
    pair,
    unpair,
    forget: () => saveDevice(''),
    retry: () => upload(),
  }
}

export type Sync = ReturnType<typeof useSync>
