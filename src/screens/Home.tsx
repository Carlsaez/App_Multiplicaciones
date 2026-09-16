import { useState } from 'react'
import { Mascot } from '../components/Mascot'
import { BigButton } from '../components/BigButton'
import { ProgressBar } from '../components/ProgressBar'
import type { ProgressState } from '../lib/storage'
import type { Screen } from '../App'

interface HomeProps {
  progress: ProgressState
  onNavigate: (screen: Screen) => void
  onSetName: (name: string) => void
}

const MAX_TABLE_STARS = 30

export function Home({ progress, onNavigate, onSetName }: HomeProps) {
  const [nameInput, setNameInput] = useState('')

  if (!progress.childName) {
    const submitName = () => {
      const trimmed = nameInput.trim()
      if (trimmed) onSetName(trimmed)
    }

    return (
      <div className="screen home-screen home-screen--onboarding">
        <Mascot mood="excited" message="¡Hola! Soy Numi, tu ayudante de multiplicaciones." />
        <h1 className="screen-title">¿Cómo te llamas?</h1>
        <form
          className="name-form"
          onSubmit={(e) => {
            e.preventDefault()
            submitName()
          }}
        >
          <input
            className="name-input"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Tu nombre"
            maxLength={20}
            autoFocus
          />
          <BigButton onClick={submitName}>¡Empezar a jugar!</BigButton>
        </form>
      </div>
    )
  }

  const totalStars = Object.values(progress.tableStars).reduce<number>((sum, s) => sum + s, 0)
  const raceWinsTotal = Object.values(progress.raceWins).reduce<number>((sum, w) => sum + w, 0)

  return (
    <div className="screen home-screen">
      <button className="icon-button settings-button" onClick={() => onNavigate({ name: 'settings' })} aria-label="Ajustes">
        ⚙️
      </button>

      <Mascot mood="happy" message={`¡Hola, ${progress.childName}!`} />

      <div className="home-stats">
        <ProgressBar value={totalStars / MAX_TABLE_STARS} label={`${totalStars} de ${MAX_TABLE_STARS} estrellas de las tablas`} />
        {progress.timeAttackBest > 0 && <p className="home-record">🏆 Récord contrarreloj: {progress.timeAttackBest} aciertos</p>}
        {progress.trueFalseBest > 0 && <p className="home-record">🏆 Récord verdad o mentira: {progress.trueFalseBest} aciertos</p>}
        {raceWinsTotal > 0 && <p className="home-record">🏁 Carreras ganadas a Numi: {raceWinsTotal}</p>}
      </div>

      <section className="mode-section">
        <h2 className="mode-section__title">Aprende</h2>
        <div className="mode-grid">
          <button className="mode-card mode-card--practice" onClick={() => onNavigate({ name: 'practice-picker' })}>
            <span className="mode-card__icon">📚</span>
            <span className="mode-card__title">Practicar tablas</span>
          </button>
          <button className="mode-card mode-card--hidden" onClick={() => onNavigate({ name: 'hidden-picker' })}>
            <span className="mode-card__icon">🔍</span>
            <span className="mode-card__title">Número escondido</span>
          </button>
          <button className="mode-card mode-card--review" onClick={() => onNavigate({ name: 'smart-review' })}>
            <span className="mode-card__icon">🎯</span>
            <span className="mode-card__title">Repaso inteligente</span>
          </button>
          <button className="mode-card mode-card--tf" onClick={() => onNavigate({ name: 'true-false' })}>
            <span className="mode-card__icon">✅</span>
            <span className="mode-card__title">¿Verdad o mentira?</span>
          </button>
        </div>
      </section>

      <section className="mode-section">
        <h2 className="mode-section__title">Juega</h2>
        <div className="mode-grid">
          <button className="mode-card mode-card--time" onClick={() => onNavigate({ name: 'time-attack' })}>
            <span className="mode-card__icon">⏱️</span>
            <span className="mode-card__title">Contrarreloj</span>
          </button>
          <button className="mode-card mode-card--memory" onClick={() => onNavigate({ name: 'memory-picker' })}>
            <span className="mode-card__icon">🃏</span>
            <span className="mode-card__title">Parejas</span>
          </button>
          <button className="mode-card mode-card--bingo" onClick={() => onNavigate({ name: 'bingo-picker' })}>
            <span className="mode-card__icon">🎱</span>
            <span className="mode-card__title">Bingo</span>
          </button>
          <button className="mode-card mode-card--race" onClick={() => onNavigate({ name: 'race' })}>
            <span className="mode-card__icon">🏁</span>
            <span className="mode-card__title">Carrera contra Numi</span>
          </button>
        </div>
      </section>

      <section className="mode-section">
        <h2 className="mode-section__title">Con un amigo</h2>
        <div className="mode-grid">
          <button className="mode-card mode-card--duel mode-card--wide" onClick={() => onNavigate({ name: 'duel' })}>
            <span className="mode-card__icon">⚔️</span>
            <span className="mode-card__title">Duelo a dos</span>
          </button>
        </div>
      </section>
    </div>
  )
}
