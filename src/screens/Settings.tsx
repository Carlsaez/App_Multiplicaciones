import { useState } from 'react'
import type { Sync } from '../hooks/useSync'
import { LockKeyhole } from 'lucide-react'
import type { ProgressState } from '../lib/storage'

interface SettingsProps {
  progress: ProgressState
  onSetName: (name: string) => void
  onSetSound: (on: boolean) => void
  onFamily: () => void
  sync: Sync
  onBack: () => void
}

export function Settings({ progress, onSetName, onSetSound, onFamily, sync, onBack }: SettingsProps) {
  const [nameInput, setNameInput] = useState(progress.childName ?? '')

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
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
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
        <div className="settings-help">
          <strong>Sincronización familiar</strong>
          <p>
            {sync.linked
              ? sync.failed
                ? 'Pendiente de conexión'
                : sync.pending
                  ? 'Enviando partidas…'
                  : 'Envío automático activo'
              : sync.revoked
                ? 'Dispositivo desvinculado'
                : 'Envío desactivado en este dispositivo'}
          </p>
          <button className="link" onClick={onFamily}>
            <LockKeyhole size={17} /> Gestionar en Familia
          </button>
        </div>
      </div>
    </div>
  )
}
