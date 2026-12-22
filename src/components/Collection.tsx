import { LockKeyhole } from 'lucide-react'
import { type AdventureKind, drawings, paints, prizeName } from '../lib/adventures'
import type { Session } from '../lib/activity'

export function Prize({ kind, index }: { kind: AdventureKind; index: number }) {
  if (kind === 'pixels')
    return (
      <svg className="prize" viewBox="0 0 9 9" role="img" aria-label={prizeName(kind, index)} shapeRendering="crispEdges">
        {drawings[index].rows
          .join('')
          .split('')
          .map((n, i) =>
            n === '0' ? null : <rect key={i} x={i % 9} y={Math.floor(i / 9)} width="1" height="1" fill={paints[Number(n) - 1]} />,
          )}
      </svg>
    )
  return (
    <img
      className="prize"
      alt={prizeName(kind, index)}
      style={{ filter: `hue-rotate(${[0, 80, 265, 135, 205][index]}deg)` }}
      src={`/art/${kind}.svg`}
    />
  )
}

export function Collection({ history }: { history: Session[] }) {
  return (
    <section className="panel collection">
      <h2>Mi colección</h2>
      <p>Completa aventuras para descubrir nuevos amigos, flores y dibujos.</p>
      {(['dragons', 'garden', 'pixels'] as const).map((kind) => {
        const unlocked = history.filter((s) => s.game === kind && s.finished).length
        return (
          <div key={kind}>
            <h3>
              {kind === 'dragons' ? 'Mis dragones' : kind === 'garden' ? 'Mis flores' : 'Mis dibujos'} · {Math.min(5, unlocked)} /
              5
            </h3>
            <div className="album">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i}>
                  {i < unlocked ? (
                    <>
                      <Prize kind={kind} index={i} />
                      <small>{prizeName(kind, i)}</small>
                    </>
                  ) : (
                    <LockKeyhole size={20} aria-label="Por descubrir" />
                  )}
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </section>
  )
}
