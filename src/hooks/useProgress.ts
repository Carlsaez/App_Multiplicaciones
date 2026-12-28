import { useCallback, useRef, useState } from 'react'
import {
  clearProgress,
  loadProgress,
  saveProgress,
  type ProgressState,
  type RaceDifficulty,
  type StarCount,
} from '../lib/storage'
import { recordAnswer as recordAnswerInFacts } from '../lib/mastery'

import { addAttempt, gameNames, individual, type Game, type Session } from '../lib/activity'

export function useProgress(screen: { name: string; table?: number | 'mix' }) {
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress())

  const current = useRef(progress)
  const active = useRef(false)
  const [unsaved, setUnsaved] = useState(false)
  const update = useCallback((updater: (prev: ProgressState) => ProgressState) => {
    const next = updater(current.current)
    current.current = next
    setUnsaved(!saveProgress(next))
    setProgress(next)
  }, [])

  const recordAnswer = useCallback(
    (a: number, b: number, correct: boolean, response?: string) => {
      if (!Object.hasOwn(gameNames, screen.name)) return
      const game = screen.name as Game
      const at = Date.now()
      const start = !active.current
      active.current = true
      update((prev) => ({
        ...prev,
        history: addAttempt(
          prev.history,
          { game, table: screen.table, id: start ? globalThis.crypto?.randomUUID?.() : undefined },
          { at, a, b, correct, response: correct ? undefined : response },
          start,
        ),
        facts: individual(game) ? recordAnswerInFacts(prev.facts, a, b, correct, at) : prev.facts,
      }))
    },
    [screen, update],
  )

  const abandon = useCallback(() => {
    active.current = false
  }, [])
  const finish = useCallback(() => {
    if (!active.current) return
    active.current = false
    update((prev) => ({ ...prev, history: [{ ...prev.history[0], finished: true }, ...prev.history.slice(1)] }))
  }, [update])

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

  const setBingoBest = useCallback(
    (key: string, seconds: number) => {
      update((prev) => ({
        ...prev,
        bingoBestTime: {
          ...prev.bingoBestTime,
          [key]: prev.bingoBestTime[key] !== undefined ? Math.min(prev.bingoBestTime[key], seconds) : seconds,
        },
      }))
    },
    [update],
  )

  const setTrueFalseBest = useCallback(
    (score: number) => {
      update((prev) => ({ ...prev, trueFalseBest: Math.max(score, prev.trueFalseBest) }))
    },
    [update],
  )

  const addRaceWin = useCallback(
    (difficulty: RaceDifficulty) => {
      update((prev) => ({
        ...prev,
        raceWins: { ...prev.raceWins, [difficulty]: (prev.raceWins[difficulty] ?? 0) + 1 },
      }))
    },
    [update],
  )

  const setChildName = useCallback(
    (name: string) => {
      update((prev) => ({ ...prev, childName: name || null }))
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
    current.current = clearProgress()
    setProgress(current.current)
    setUnsaved(false)
  }, [])

  return {
    progress,
    unsaved,
    round: { finish, abandon, move: (correct: boolean) => recordAnswer(0, 0, correct) },
    recordAnswer,
    saveExam: (session: Session) => update(prev => ({ ...prev, history: [session, ...prev.history] })),
    setTableStars,
    setTimeAttackBest,
    setMemoryBest,
    setBingoBest,
    setTrueFalseBest,
    addRaceWin,
    setChildName,
    setSoundOn,
    resetProgress,
  }
}

export type UseProgressReturn = ReturnType<typeof useProgress>
