import { TABLES } from './tables'
import type { StarCount } from './storage'

/** Regla de Practicar: sin fallos, 3 estrellas; hasta 2 fallos, 2; más, 1. */
export function starsForWrongCount(wrongCount: number): StarCount {
  if (wrongCount === 0) return 3
  if (wrongCount <= 2) return 2
  return 1
}

/**
 * Estrellas según el porcentaje de aciertos, para juegos que no cuentan
 * fallos por pregunta (como ¿Verdad o mentira?, con preguntas a contrarreloj).
 */
export function starsForRatio(correct: number, total: number): StarCount {
  if (total === 0) return 1
  const ratio = correct / total
  if (ratio >= 0.9) return 3
  if (ratio >= 0.7) return 2
  return 1
}

/**
 * Tablas con al menos una estrella, para no preguntar por tablas que el niño
 * todavía no ha empezado a practicar. Si no hay ninguna, usa todas.
 */
export function eligibleTables(tableStars: Record<number, StarCount>): number[] {
  const withStars = Object.entries(tableStars)
    .filter(([table, stars]) => TABLES.includes(Number(table)) && stars > 0)
    .map(([table]) => Number(table))
  return withStars.length > 0 ? withStars : TABLES
}
