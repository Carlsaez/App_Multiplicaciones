import { useState } from 'react'
import { useProgress } from './hooks/useProgress'
import { Home } from './screens/Home'
import { TablePicker } from './screens/TablePicker'
import { Practice } from './screens/Practice'
import { TimeAttack } from './screens/TimeAttack'
import { Memory } from './screens/Memory'
import { SmartReview } from './screens/SmartReview'
import { Bingo } from './screens/Bingo'
import { TrueFalse } from './screens/TrueFalse'
import { Race } from './screens/Race'
import { HiddenNumber } from './screens/HiddenNumber'
import { Duel } from './screens/Duel'
import { Settings } from './screens/Settings'

export type Screen =
  | { name: 'home' }
  | { name: 'settings' }
  | { name: 'practice-picker' }
  | { name: 'practice'; table: number }
  | { name: 'time-attack' }
  | { name: 'memory-picker' }
  | { name: 'memory'; table: number | 'mix' }
  | { name: 'smart-review' }
  | { name: 'bingo-picker' }
  | { name: 'bingo'; table: number | 'mix' }
  | { name: 'true-false' }
  | { name: 'race' }
  | { name: 'hidden-picker' }
  | { name: 'hidden'; table: number | 'mix' }
  | { name: 'duel' }

function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const {
    progress,
    recordAnswer,
    setTableStars,
    setTimeAttackBest,
    setMemoryBest,
    setBingoBest,
    setTrueFalseBest,
    addRaceWin,
    setChildName,
    setSoundOn,
    resetProgress,
  } = useProgress()

  const goHome = () => setScreen({ name: 'home' })

  return (
    <div className="app-shell">
      {screen.name === 'home' && <Home progress={progress} onNavigate={setScreen} onSetName={setChildName} />}

      {screen.name === 'settings' && (
        <Settings progress={progress} onSetName={setChildName} onSetSound={setSoundOn} onReset={resetProgress} onBack={goHome} />
      )}

      {screen.name === 'practice-picker' && (
        <TablePicker
          title="Elige una tabla"
          subtitle="¿Qué tabla quieres practicar?"
          tableStars={progress.tableStars}
          onPick={(table) => {
            if (table !== 'mix') setScreen({ name: 'practice', table })
          }}
          onBack={goHome}
        />
      )}

      {screen.name === 'practice' && (
        <Practice
          key={screen.table}
          table={screen.table}
          soundOn={progress.soundOn}
          onRecordAnswer={recordAnswer}
          onFinish={(stars) => setTableStars(screen.table, stars)}
          onExit={goHome}
        />
      )}

      {screen.name === 'time-attack' && (
        <TimeAttack
          progress={progress}
          soundOn={progress.soundOn}
          onRecordAnswer={recordAnswer}
          onFinish={setTimeAttackBest}
          onExit={goHome}
        />
      )}

      {screen.name === 'memory-picker' && (
        <TablePicker
          title="Elige una tabla"
          subtitle="¿Con qué tabla quieres jugar a las parejas?"
          tableStars={progress.tableStars}
          allowMix
          onPick={(table) => setScreen({ name: 'memory', table })}
          onBack={goHome}
        />
      )}

      {screen.name === 'memory' && (
        <Memory
          key={String(screen.table)}
          table={screen.table}
          soundOn={progress.soundOn}
          bestMoves={progress.memoryBestMoves}
          onFinish={setMemoryBest}
          onExit={goHome}
        />
      )}

      {screen.name === 'smart-review' && (
        <SmartReview progress={progress} soundOn={progress.soundOn} onRecordAnswer={recordAnswer} onExit={goHome} />
      )}

      {screen.name === 'bingo-picker' && (
        <TablePicker
          title="Elige una tabla"
          subtitle="¿Con qué tabla jugamos al bingo?"
          tableStars={progress.tableStars}
          allowMix
          onPick={(table) => setScreen({ name: 'bingo', table })}
          onBack={goHome}
        />
      )}

      {screen.name === 'bingo' && (
        <Bingo
          key={String(screen.table)}
          table={screen.table}
          soundOn={progress.soundOn}
          bestTimes={progress.bingoBestTime}
          onRecordAnswer={recordAnswer}
          onFinish={setBingoBest}
          onExit={goHome}
        />
      )}

      {screen.name === 'true-false' && (
        <TrueFalse
          progress={progress}
          soundOn={progress.soundOn}
          onRecordAnswer={recordAnswer}
          onFinish={setTrueFalseBest}
          onExit={goHome}
        />
      )}

      {screen.name === 'race' && (
        <Race progress={progress} soundOn={progress.soundOn} onRecordAnswer={recordAnswer} onWin={addRaceWin} onExit={goHome} />
      )}

      {screen.name === 'hidden-picker' && (
        <TablePicker
          title="Elige una tabla"
          subtitle="Adivina el número que falta"
          tableStars={progress.tableStars}
          allowMix
          onPick={(table) => setScreen({ name: 'hidden', table })}
          onBack={goHome}
        />
      )}

      {screen.name === 'hidden' && (
        <HiddenNumber
          key={String(screen.table)}
          table={screen.table}
          soundOn={progress.soundOn}
          onRecordAnswer={recordAnswer}
          onExit={goHome}
        />
      )}

      {screen.name === 'duel' && <Duel progress={progress} soundOn={progress.soundOn} onExit={goHome} />}
    </div>
  )
}

export default App
