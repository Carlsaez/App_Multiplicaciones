import { useEffect, useEffectEvent, useState } from 'react'

/**
 * Cuenta atrás en segundos. Se reinicia a `seconds` cada vez que `active`
 * pasa a `true`, así que reactivar el modo (jugar otra vez) reinicia el
 * cronómetro automáticamente.
 */
export function useTimer(seconds: number, onExpire: () => void, active: boolean): number {
  const [remaining, setRemaining] = useState(seconds)
  const expire = useEffectEvent(onExpire)

  useEffect(() => {
    if (!active) return
    const deadline = Date.now() + seconds * 1000
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setRemaining(left || seconds)
      if (left === 0) {
        clearInterval(id)
        expire()
      }
    }, 250)
    return () => clearInterval(id)
  }, [active, seconds])

  return remaining
}
