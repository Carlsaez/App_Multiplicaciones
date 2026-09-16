/**
 * Sonidos sintetizados con Web Audio API: no hace falta cargar ni empaquetar
 * ningún fichero de audio, y funcionan igual sin conexión.
 */

let audioCtx: AudioContext | null = null

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null

  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null

  if (!audioCtx) {
    audioCtx = new Ctor()
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume()
  }
  return audioCtx
}

function playTone(freq: number, durationMs: number, delayMs = 0, type: OscillatorType = 'sine', volume = 0.2) {
  const ctx = getContext()
  if (!ctx) return

  const startTime = ctx.currentTime + delayMs / 1000
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = type
  osc.frequency.setValueAtTime(freq, startTime)
  gain.gain.setValueAtTime(0, startTime)
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + durationMs / 1000)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(startTime)
  osc.stop(startTime + durationMs / 1000 + 0.02)
}

export function playCorrect(): void {
  playTone(523.25, 120, 0)
  playTone(659.25, 160, 100)
  playTone(783.99, 220, 200)
}

export function playWrong(): void {
  playTone(220, 180, 0, 'sawtooth', 0.12)
  playTone(180, 220, 90, 'sawtooth', 0.12)
}

export function playStar(): void {
  playTone(659.25, 100, 0)
  playTone(783.99, 100, 90)
  playTone(987.77, 100, 180)
  playTone(1174.66, 220, 270)
}

export function playTimeUp(): void {
  playTone(392, 200, 0, 'triangle', 0.15)
  playTone(329.63, 260, 180, 'triangle', 0.15)
  playTone(261.63, 340, 380, 'triangle', 0.15)
}

/** Ejecuta un sonido solo si el interruptor de sonido está activado. */
export function playIfEnabled(enabled: boolean, fn: () => void): void {
  if (enabled) fn()
}
