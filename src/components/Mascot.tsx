export type MascotMood = 'happy' | 'excited' | 'thinking' | 'sad' | 'celebrating'

export function Mascot({ mood = 'happy', message }: { mood?: MascotMood; message?: string }) {
  return (
    <div className="mascot">
      <img width="80" height="76" src="/art/numi.svg" className={`mascot__face mascot__face--${mood}`} alt="" />
      {message && <p className="mascot__message">{message}</p>}
    </div>
  )
}
