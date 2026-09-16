import { useEffect, useRef, useState } from 'react'

/**
 * Cuenta atrás en segundos. Se reinicia a `seconds` cada vez que `active`
 * pasa a `true`, así que reactivar el modo (jugar otra vez) reinicia el
 * cronómetro automáticamente.
 */
export function useTimer(seconds: number, onExpire: () => void, active: boolean): number {
  const [remaining, setRemaining] = useState(seconds)
  const onExpireRef = useRef(onExpire)
  onExpireRef.current = onExpire

  useEffect(() => {
    if (!active) return
    setRemaining(seconds)
    // Solo queremos reiniciar cuando el modo pasa a estar activo (o cambia
    // la duración configurada), no en cada tick del propio cronómetro.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, seconds])

  useEffect(() => {
    if (!active) return
    if (remaining <= 0) {
      onExpireRef.current()
      return
    }
    const id = setTimeout(() => setRemaining((r) => r - 1), 1000)
    return () => clearTimeout(id)
  }, [active, remaining])

  return remaining
}
