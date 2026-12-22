import { createContext } from 'react'

export const RoundContext = createContext({
  finish: () => {},
  abandon: () => {},
  move: (_correct: boolean) => {},
})
