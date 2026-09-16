import { useCallback, useState } from 'react'
import { clearProgress, loadProgress, saveProgress, type ProgressState, type StarCount } from '../lib/storage'
import { recordAnswer as recordAnswerInFacts } from '../lib/mastery'

export function useProgress() {
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress())

  const update = useCallback((updater: (prev: ProgressState) => ProgressState) => {
    setProgress((prev) => {
      const next = updater(prev)
      saveProgress(next)
      return next
    })
  }, [])

  const recordAnswer = useCallback(
    (a: number, b: number, correct: boolean) => {
      update((prev) => ({ ...prev, facts: recordAnswerInFacts(prev.facts, a, b, correct) }))
    },
    [update],
  )

  const setTableStars = useCallback(
    (table: number, stars: StarCount) => {
      update((prev) => ({
        ...prev,
        tableStars: {
          ...prev.tableStars,
          [table]: Math.max(stars, prev.tableStars[table] ?? 0) as StarCount,
        },
      }))
    },
    [update],
  )

  const setTimeAttackBest = useCallback(
    (score: number) => {
      update((prev) => ({ ...prev, timeAttackBest: Math.max(score, prev.timeAttackBest) }))
    },
    [update],
  )

  const setMemoryBest = useCallback(
    (key: string, moves: number) => {
      update((prev) => ({
        ...prev,
        memoryBestMoves: {
          ...prev.memoryBestMoves,
          [key]: prev.memoryBestMoves[key] !== undefined ? Math.min(prev.memoryBestMoves[key], moves) : moves,
        },
      }))
    },
    [update],
  )

  const setChildName = useCallback(
    (name: string) => {
      update((prev) => ({ ...prev, childName: name }))
    },
    [update],
  )

  const setSoundOn = useCallback(
    (on: boolean) => {
      update((prev) => ({ ...prev, soundOn: on }))
    },
    [update],
  )

  const resetProgress = useCallback(() => {
    setProgress(clearProgress())
  }, [])

  return {
    progress,
    recordAnswer,
    setTableStars,
    setTimeAttackBest,
    setMemoryBest,
    setChildName,
    setSoundOn,
    resetProgress,
  }
}

export type UseProgressReturn = ReturnType<typeof useProgress>
