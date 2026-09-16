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

  return (
    <div className="screen home-screen">
      <button className="icon-button settings-button" onClick={() => onNavigate({ name: 'settings' })} aria-label="Ajustes">
        ⚙️
      </button>

      <Mascot mood="happy" message={`¡Hola, ${progress.childName}!`} />

      <div className="home-stats">
        <ProgressBar value={totalStars / 30} label={`${totalStars} de 30 estrellas`} />
        {progress.timeAttackBest > 0 && <p className="home-record">🏆 Récord contrarreloj: {progress.timeAttackBest} aciertos</p>}
      </div>

      <div className="mode-grid">
        <button className="mode-card mode-card--practice" onClick={() => onNavigate({ name: 'practice-picker' })}>
          <span className="mode-card__icon">📚</span>
          <span className="mode-card__title">Practicar tablas</span>
        </button>
        <button className="mode-card mode-card--time" onClick={() => onNavigate({ name: 'time-attack' })}>
          <span className="mode-card__icon">⏱️</span>
          <span className="mode-card__title">Contrarreloj</span>
        </button>
        <button className="mode-card mode-card--memory" onClick={() => onNavigate({ name: 'memory-picker' })}>
          <span className="mode-card__icon">🃏</span>
          <span className="mode-card__title">Parejas</span>
        </button>
        <button className="mode-card mode-card--review" onClick={() => onNavigate({ name: 'smart-review' })}>
          <span className="mode-card__icon">🎯</span>
          <span className="mode-card__title">Repaso inteligente</span>
        </button>
      </div>
    </div>
  )
}
