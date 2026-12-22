import { useEffect, useEffectEvent, useRef, useState } from 'react'

// Conserva hasta las fracciones de segundo al detenerse para leer una pista.
export function useTimer(seconds: number, onExpire: () => void, active: boolean, paused = false): number {
  const [remaining, setRemaining] = useState(seconds)
  const left = useRef(seconds * 1000)
  const expire = useEffectEvent(onExpire)

  useEffect(() => {
    if (!active) {
      left.current = seconds * 1000
      return
    }
    if (paused) return
    const deadline = Date.now() + left.current
    const id = setInterval(() => {
      const ms = deadline - Date.now()
      setRemaining(ms <= 0 ? seconds : Math.ceil(ms / 1000))
      if (ms <= 0) {
        clearInterval(id)
        expire()
      }
    }, 100)
    return () => {
      clearInterval(id)
      left.current = Math.max(0, deadline - Date.now())
    }
  }, [active, seconds, paused])

  return active ? remaining : seconds
}
