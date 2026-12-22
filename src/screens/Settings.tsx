import { useState } from 'react'
import { BigButton } from '../components/BigButton'
import type { ProgressState } from '../lib/storage'

interface SettingsProps {
  progress: ProgressState
  onSetName: (name: string) => void
  onSetSound: (on: boolean) => void
  onReset: () => void
  onBack: () => void
}

export function Settings({ progress, onSetName, onSetSound, onReset, onBack }: SettingsProps) {
  const [nameInput, setNameInput] = useState(progress.childName ?? '')
  const [confirmingReset, setConfirmingReset] = useState(false)

  const commitName = () => {
    const trimmed = nameInput.trim()
    onSetName(trimmed)
    setNameInput(trimmed)
  }

  return (
    <div className="screen settings-screen">
      <button className="icon-button back-button" onClick={onBack} aria-label="Volver">
        ←
      </button>
      <h1 className="screen-title">Ajustes</h1>

      <div className="settings-section">
        <label className="settings-label" htmlFor="name-field">
          Tu nombre (opcional)
        </label>
        <input
          id="name-field"
          className="name-input"
          value={nameInput}
          maxLength={20}
          onChange={(e) => setNameInput(e.target.value)}
          onBlur={commitName}
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
        />
      </div>

      <div className="settings-section">
        <label className="settings-row settings-row--toggle">
          <span>Sonido</span>
          <input type="checkbox" checked={progress.soundOn} onChange={(e) => onSetSound(e.target.checked)} />
        </label>
      </div>

      <div className="settings-section">
        <p className="settings-help">
          Para instalar la app: abre esta página en Safari, toca «Compartir» y elige «Añadir a pantalla de inicio».
        </p>
      </div>

      <div className="settings-section">
        {confirmingReset ? (
          <div className="settings-confirm">
            <p>¿Borrar el nombre, las estrellas, los récords y el historial de partidas? No se puede deshacer.</p>
            <div className="settings-confirm__actions">
              <BigButton variant="ghost" onClick={() => setConfirmingReset(false)}>
                Cancelar
              </BigButton>
              <BigButton
                variant="accent"
                onClick={() => {
                  onReset()
                  setNameInput('')
                  setConfirmingReset(false)
                }}
              >
                Borrar progreso
              </BigButton>
            </div>
          </div>
        ) : (
          <BigButton variant="ghost" onClick={() => setConfirmingReset(true)}>
            Borrar progreso
          </BigButton>
        )}
      </div>
    </div>
  )
}
