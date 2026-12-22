import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { CloudCheck, CloudUpload, LockKeyhole, RefreshCw, ShieldCheck, TabletSmartphone } from 'lucide-react'
import type { Screen } from '../App'
import type { Sync } from '../hooks/useSync'
import { FamilyError, readCloud, request, type Snapshot } from '../lib/familyApi'
import { mergeSessions } from '../lib/sessions'
import type { ProgressState } from '../lib/storage'
import { Dashboard } from './Dashboard'

interface Props {
  progress: ProgressState
  sync: Sync
  onNavigate: (screen: Screen) => void
  onReset: () => void
}

interface Auth {
  token: string
  expires: number
}

function PinField({ label, autoFocus = false }: { label: string; autoFocus?: boolean }) {
  return (
    <label className="pin-label">
      {label}
      <input
        required
        type="password"
        inputMode="numeric"
        pattern="[0-9]{4,8}"
        minLength={4}
        maxLength={8}
        name="pin"
        autoComplete="off"
        autoFocus={autoFocus}
        placeholder="••••"
      />
    </label>
  )
}

export function Family(props: Props) {
  const [auth, setAuth] = useState<Auth | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    const pin = new FormData(event.currentTarget).get('pin')
    event.currentTarget.reset()
    setBusy(true)
    setMessage('')
    setError('')
    try {
      const result = await request<Auth>('login', { pin })
      if (!document.hidden) setAuth(result)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (!auth) return
    const lock = () => setAuth(null)
    const hide = () => {
      if (document.hidden) lock()
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', lock)
    const timeout = setTimeout(lock, Math.max(0, auth.expires - Date.now()))
    return () => {
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', lock)
      clearTimeout(timeout)
      void request('logout', { token: auth.token }, true).catch(() => {})
    }
  }, [auth])

  const closePanel = useCallback((note = '') => {
    setMessage(note)
    setAuth(null)
    window.scrollTo(0, 0)
  }, [])

  if (auth) return <ParentPanel {...props} token={auth.token} lock={closePanel} />

  return (
    <main className="gate">
      <form className="panel" onSubmit={login}>
        <div className="pin-icon">
          <LockKeyhole size={32} />
        </div>
        <h1>Panel familiar</h1>
        <p>Introduce tu PIN para consultar el progreso y gestionar los dispositivos.</p>
        <PinField label="PIN de padres" autoFocus />
        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
        <button className="family-primary" disabled={busy}>
          {busy ? 'Comprobando…' : 'Entrar al panel'}
        </button>
        <button type="button" className="link" onClick={() => props.onNavigate({ name: 'home' })}>
          Volver a jugar
        </button>
      </form>
      <p>
        <TabletSmartphone size={20} />
        La primera vez, entra desde el iPad y activa el envío de partidas. Después podrás verlas aquí desde tu móvil.
      </p>
    </main>
  )
}

function ParentPanel({
  token,
  lock,
  sync,
  progress,
  onNavigate,
  onReset,
}: Props & { token: string; lock: (message?: string) => void }) {
  const [cloud, setCloud] = useState<Snapshot>()
  const snapshot = useRef<Snapshot | undefined>(undefined)
  const [refresh, setRefresh] = useState(0)
  const [reading, setReading] = useState(false)
  const [offline, setOffline] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [local, setLocal] = useState(false)
  const [confirmation, setConfirmation] = useState<'local' | 'cloud' | null>(null)

  useEffect(() => {
    let obsolete = false
    let timer: ReturnType<typeof setTimeout>
    const load = async () => {
      setReading(true)
      try {
        const data = await readCloud(token, snapshot.current)
        if (obsolete) return
        snapshot.current = data
        setCloud(data)
        setOffline(false)
      } catch (e) {
        if (obsolete) return
        if (e instanceof FamilyError && e.status === 401) return lock('Sesión finalizada. Introduce el PIN otra vez.')
        setOffline(true)
      } finally {
        if (!obsolete) {
          setReading(false)
          timer = setTimeout(load, 15000)
        }
      }
    }
    void load()
    return () => {
      obsolete = true
      clearTimeout(timer)
    }
  }, [token, refresh, sync.linked, sync.pending, lock])

  async function run(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await action()
      setRefresh((n) => n + 1)
    } catch (e) {
      if (e instanceof FamilyError && e.status === 401) lock('Sesión finalizada.')
      else setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const changePin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const [pin, repeat] = new FormData(event.currentTarget).getAll('pin')
    if (pin !== repeat) {
      setError('Los PIN no coinciden.')
      return
    }
    event.currentTarget.reset()
    void run(async () => {
      await request('changePin', { token, pin })
      lock('PIN cambiado. Utiliza el nuevo PIN en todos tus dispositivos.')
    })
  }

  const phone = !sync.linked && Boolean(cloud?.devices || cloud?.count) && !progress.history.length
  const showLocal = !sync.linked && (local || (!cloud?.devices && !cloud?.count))
  const history = showLocal
    ? progress.history
    : sync.linked
      ? mergeSessions(cloud?.history ?? [], progress.history)
      : (cloud?.history ?? [])
  const deviceInfo = (
    <div className="cloud-info">
      <div>
        <strong>
          {sync.linked
            ? 'Este dispositivo envía partidas'
            : local
              ? 'Estás viendo las partidas locales'
              : cloud?.devices || cloud?.count
                ? 'Estás viendo el progreso familiar'
                : 'Vincula el dispositivo de juego'}
        </strong>
        <p>
          {sync.linked
            ? sync.failed
              ? 'Hay partidas pendientes. Se enviarán al recuperar la conexión.'
              : sync.pending
                ? 'Enviando partidas…'
                : 'Las partidas se guardan automáticamente. Puedes cerrar el panel y seguir jugando.'
            : 'Activa el envío solo donde juega tu hija. Se incluirán las partidas anteriores de este navegador.'}
        </p>
      </div>
      {!sync.linked && (
        <button className="family-primary" disabled={busy || !cloud} onClick={() => run(() => sync.pair(token))}>
          <CloudUpload size={19} />
          Activar envío aquí
        </button>
      )}
    </div>
  )
  return (
    <>
      <section className="wide panel cloud-panel">
        <div className="cloud-head">
          <h2>
            <ShieldCheck /> Acceso de padres
          </h2>
          <button onClick={() => lock()}>
            <LockKeyhole size={17} /> Bloquear
          </button>
        </div>
        {!phone && deviceInfo}
        <div className="cloud-footer">
          <span>
            <CloudCheck size={18} />
            {offline
              ? 'Sin conexión. Mostrando los últimos datos disponibles.'
              : !cloud
                ? 'Conectando…'
                : cloud.updated
                  ? 'Sincronizado · ' +
                    new Date(cloud.updated).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })
                  : 'Todavía no hay partidas en la nube'}
          </span>
          <button
            disabled={reading}
            onClick={() => {
              void sync.retry()
              setRefresh((n) => n + 1)
            }}
          >
            <RefreshCw size={16} />
            Actualizar
          </button>
        </div>
        {!sync.linked && progress.history.length > 0 && Boolean(cloud?.count || cloud?.devices) && (
          <button className="link" onClick={() => setLocal(!local)}>
            {local ? 'Ver progreso sincronizado' : 'Ver solo las partidas de este navegador'}
          </button>
        )}
        <details className="admin-options">
          <summary>PIN y dispositivos</summary>
          {phone && deviceInfo}
          <p>Elige de 4 a 8 cifras. Al cambiar el PIN se cierran las sesiones de padres.</p>
          <form onSubmit={changePin}>
            <PinField label="Nuevo PIN" />
            <PinField label="Repite el PIN" />
            <button className="family-primary" disabled={busy}>
              Cambiar PIN
            </button>
          </form>
          {sync.linked && (
            <button className="link" disabled={busy} onClick={() => run(() => sync.unpair(token))}>
              Dejar de enviar desde aquí
            </button>
          )}
          <div className="danger-zone">
            <button onClick={() => setConfirmation('local')}>Borrar progreso local</button>
            <button onClick={() => setConfirmation('cloud')}>Borrar historial de la nube</button>
          </div>
          {confirmation && (
            <div className="confirm-reset">
              <p>
                {confirmation === 'local'
                  ? 'Se borrarán las partidas y los récords de este navegador. El historial de la nube se conserva.'
                  : 'Se borrará el historial de la nube y se desvincularán todos los dispositivos. Las partidas locales se conservan.'}{' '}
                No se puede deshacer.
              </p>
              <button onClick={() => setConfirmation(null)}>Cancelar</button>
              <button
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    if (confirmation === 'cloud') {
                      await request('clear', { token })
                      sync.forget()
                      setCloud(undefined)
                      snapshot.current = undefined
                    } else onReset()
                    setConfirmation(null)
                  })
                }
              >
                Confirmar borrado
              </button>
            </div>
          )}
        </details>
        {error && <p role="alert">{error}</p>}
      </section>
      {(cloud || (showLocal && progress.history.length > 0)) && (
        <Dashboard
          progress={{ ...progress, history, childName: showLocal || sync.linked ? progress.childName : null }}
          synced={!showLocal}
          onNavigate={onNavigate}
        />
      )}
    </>
  )
}
