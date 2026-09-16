import type { StarCount } from '../lib/storage'

interface StarRatingProps {
  stars: StarCount
  size?: 'sm' | 'lg'
  animate?: boolean
}

export function StarRating({ stars, size = 'sm', animate }: StarRatingProps) {
  return (
    <div className={`star-rating star-rating--${size}`}>
      {[1, 2, 3].map((i) => {
        const filled = i <= stars
        const classNames = ['star', filled ? 'star--filled' : '', animate && filled ? 'star--pop' : ''].filter(Boolean).join(' ')
        return (
          <span key={i} className={classNames} style={animate ? { animationDelay: `${i * 0.15}s` } : undefined}>
            ⭐
          </span>
        )
      })}
    </div>
  )
}
