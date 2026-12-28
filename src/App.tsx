import { Exam } from './screens/Exam'
import { useState } from 'react'
import { useProgress } from './hooks/useProgress'
import { Header, Home } from './screens/Home'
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

import { RoundContext } from './hooks/round'
import { Adventure } from './screens/Adventure'
import type { AdventureKind } from './lib/adventures'
import { Challenge } from './screens/Challenge'
import { Family } from './screens/Family'
import { useSync } from './hooks/useSync'
import { Achievements } from './screens/Dashboard'
import { gameNames } from './lib/activity'
import type { ChallengeKind } from './lib/challenges'

export type Screen =
  | { name: 'family' | 'progress' | 'daily' | 'exam' }
  | { name: 'challenge-picker'; kind: ChallengeKind | Exclude<AdventureKind, 'garden'> }
  | { name: ChallengeKind | AdventureKind; table: number | 'mix' }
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
    round,
    unsaved,
    recordAnswer,
    saveExam,
    setTableStars,
    setTimeAttackBest,
    setMemoryBest,
    setBingoBest,
    setTrueFalseBest,
    addRaceWin,
    setChildName,
    setSoundOn,
    resetProgress,
  } = useProgress(screen)

  const sync = useSync(progress.history)

  const navigate = (next: Screen) => {
    round.abandon()
    setScreen(next)
    window.scrollTo(0, 0)
  }
  const goHome = () => navigate({ name: 'home' })
  const mainPage = ['home', 'family', 'progress', 'settings'].includes(screen.name)

  return (
    <RoundContext.Provider value={round}>
      {mainPage && <Header page={screen.name} progress={progress} onNavigate={navigate} />}
      {unsaved && <p role="alert">No se ha podido guardar el progreso. Los últimos cambios se perderán al cerrar la página.</p>}
      <div className="app-shell">
        {screen.name === 'home' && <Home progress={progress} onNavigate={navigate} />}
        {screen.name === 'exam' && <Exam onExit={goHome} onFinish={saveExam} />}
        {screen.name === 'family' && <Family progress={progress} sync={sync} onReset={resetProgress} onNavigate={navigate} />}
        {screen.name === 'progress' && <Achievements progress={progress} onNavigate={navigate} />}
        {screen.name === 'challenge-picker' && (
          <TablePicker
            title={gameNames[screen.kind]}
            subtitle="Elige una tabla o prueba con todas"
            allowMix
            tableStars={progress.tableStars}
            onPick={(table) => navigate({ name: screen.kind, table })}
            onBack={goHome}
          />
        )}
        {(screen.name === 'balloons' || screen.name === 'sequence' || screen.name === 'treasure') && (
          <Challenge
            kind={screen.name}
            table={screen.table}
            soundOn={progress.soundOn}
            onRecordAnswer={recordAnswer}
            onExit={goHome}
          />
        )}

        {(screen.name === 'dragons' || screen.name === 'garden' || screen.name === 'pixels') && (
          <Adventure
            kind={screen.name}
            table={screen.table}
            completed={progress.history.filter((s) => s.game === screen.name && s.finished).length}
            soundOn={progress.soundOn}
            onRecordAnswer={recordAnswer}
            onExit={goHome}
          />
        )}

        {screen.name === 'settings' && (
          <Settings
            progress={progress}
            onSetName={setChildName}
            onSetSound={setSoundOn}
            onFamily={() => navigate({ name: 'family' })}
            sync={sync}
            onBack={goHome}
          />
        )}

        {screen.name === 'practice-picker' && (
          <TablePicker
            title="Elige una tabla"
            subtitle="¿Qué tabla quieres practicar?"
            tableStars={progress.tableStars}
            onPick={(table) => {
              if (table !== 'mix') navigate({ name: 'practice', table })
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
            onPick={(table) => navigate({ name: 'memory', table })}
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

        {(screen.name === 'smart-review' || screen.name === 'daily') && (
          <SmartReview
            daily={screen.name === 'daily'}
            progress={progress}
            soundOn={progress.soundOn}
            onRecordAnswer={recordAnswer}
            onExit={goHome}
          />
        )}

        {screen.name === 'bingo-picker' && (
          <TablePicker
            title="Elige una tabla"
            subtitle="¿Con qué tabla jugamos al bingo?"
            tableStars={progress.tableStars}
            allowMix
            onPick={(table) => navigate({ name: 'bingo', table })}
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
            onPick={(table) => navigate({ name: 'hidden', table })}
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
    </RoundContext.Provider>
  )
}

export default App
