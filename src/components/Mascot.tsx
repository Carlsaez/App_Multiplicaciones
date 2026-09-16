export type MascotMood = 'happy' | 'excited' | 'thinking' | 'sad' | 'celebrating'

const FACES: Record<MascotMood, string> = {
  happy: '😊',
  excited: '🤩',
  thinking: '🤔',
  sad: '😅',
  celebrating: '🥳',
}

interface MascotProps {
  mood?: MascotMood
  message?: string
}

export function Mascot({ mood = 'happy', message }: MascotProps) {
  return (
    <div className="mascot">
      <div className={`mascot__face mascot__face--${mood}`} aria-hidden="true">
        {FACES[mood]}
      </div>
      {message && <p className="mascot__message">{message}</p>}
    </div>
  )
}
