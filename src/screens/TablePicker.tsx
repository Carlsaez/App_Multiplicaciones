import { StarRating } from '../components/StarRating'
import type { StarCount } from '../lib/storage'

interface TablePickerProps {
  title: string
  subtitle?: string
  tableStars: Record<number, StarCount>
  /** Añade una casilla "Mezcla" con multiplicaciones de todas las tablas. */
  allowMix?: boolean
  onPick: (table: number | 'mix') => void
  onBack: () => void
}

const TABLES = Array.from({ length: 10 }, (_, i) => i + 1)

export function TablePicker({ title, subtitle, tableStars, allowMix, onPick, onBack }: TablePickerProps) {
  return (
    <div className="screen table-picker-screen">
      <button className="icon-button back-button" onClick={onBack} aria-label="Volver">
        ←
      </button>
      <h1 className="screen-title">{title}</h1>
      {subtitle && <p className="screen-subtitle">{subtitle}</p>}
      <div className="table-grid">
        {TABLES.map((table) => (
          <button key={table} className="table-tile" onClick={() => onPick(table)}>
            <span className="table-tile__number">{table}</span>
            <StarRating stars={tableStars[table] ?? 0} size="sm" />
          </button>
        ))}
        {allowMix && (
          <button className="table-tile table-tile--mix" onClick={() => onPick('mix')}>
            <span className="table-tile__number">🔀</span>
            <span className="table-tile__label">Mezcla</span>
          </button>
        )}
      </div>
    </div>
  )
}
