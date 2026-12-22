export const TABLES = Array.from({ length: 9 }, (_, i) => i + 2)
export const FACT_COUNT = (TABLES.length * (TABLES.length + 1)) / 2

export function playable({ a, b }: { a: number; b: number }) {
  return TABLES.includes(a) && TABLES.includes(b)
}

export function totalStars(stars: Record<number, number>) {
  return TABLES.reduce((total, table) => total + (stars[table] ?? 0), 0)
}
