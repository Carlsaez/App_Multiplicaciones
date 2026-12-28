import { ExamScore } from './Exam'
import { Collection } from '../components/Collection'
import { TABLES, FACT_COUNT, totalStars } from '../lib/tables'
import { useState } from 'react'
import { ArrowRight, CalendarCheck, CheckCircle2, Crosshair, Gamepad2, Star, Trophy } from 'lucide-react'
import { sessionKey } from '../lib/sessions'
import { gameNames, individual, report, summarize, type Session } from '../lib/activity'
import type { ProgressState } from '../lib/storage'
import type { Screen } from '../App'

interface Props {
  progress: ProgressState
  onNavigate: (screen: Screen) => void
}

const date = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })
const stamp = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' })
const weekday = new Intl.DateTimeFormat('es-ES', { weekday: 'short' })
const percent = (n: number | null) => (n === null ? '—' : n + ' %')

function History({ recent, history }: { recent: Session[]; history: Session[] }) {
  const [all, setAll] = useState(false)
  const sessions = all ? history : recent
  const [limit, setLimit] = useState(10)
  return (
    <section className="panel history">
      <div className="section-head">
        <h2>{all ? 'Historial completo' : 'Historial de partidas'}</h2>
        <button
          className="link"
          aria-pressed={all}
          onClick={() => {
            setAll(!all)
            setLimit(10)
          }}
        >
          {all ? 'Ver periodo seleccionado' : 'Ver todo el historial'}
        </button>
      </div>
      {!sessions.length && <p>Las partidas aparecerán aquí al responder por primera vez.</p>}
      {sessions.slice(0, limit).map((session) => {
        const { attempts, game, table, finished } = session
        const { correct, total } = summarize(attempts)
        return (
          <details key={all + '-' + sessionKey(session)}>
            <summary>
              <div>
                <strong>
                  {gameNames[game]}
                  {table && (table === 'mix' ? ' · Mezcla' : ' · Tabla del ' + table)}
                </strong>
                <small>{stamp.format(attempts[0].at)}</small>
              </div>
              <span>
                {game === 'duel'
                  ? `${total} ${total === 1 ? 'respuesta' : 'respuestas'} entre ambos`
                  : game === 'memory'
                    ? `${correct} ${correct === 1 ? 'pareja' : 'parejas'} en ${total} ${total === 1 ? 'intento' : 'intentos'}`
                    : `Aciertos ${correct}/${total}`}
              </span>
              <b className={finished ? 'complete' : ''}>{finished ? 'Terminada' : 'Sin terminar'}</b>
            </summary>
            {game === 'exam' && <ExamScore session={session} />}
            <div className="details">
              {attempts.map((item, j) => (
                <span className={item.correct ? 'complete' : 'miss'} key={j}>
                  {item.correct ? '✓' : '✗'}{' '}
                  {individual(game) ? `${item.a} × ${item.b} = ${item.a * item.b}` : `Intento ${j + 1}`}
                  {item.response && (
                    <small>
                      {game === 'hidden' ? 'Factor elegido' : game === 'true-false' ? 'Resultado propuesto' : 'Respondió'}{' '}
                      {item.response}
                    </small>
                  )}
                </span>
              ))}
            </div>
          </details>
        )
      })}
      {sessions.length > limit && (
        <button className="link" onClick={() => setLimit(limit + 10)}>
          Ver más partidas
        </button>
      )}
    </section>
  )
}

export function Dashboard({ progress, onNavigate, synced }: Props & { synced: boolean }) {
  const [days, setDays] = useState(7)
  const data = report(progress.history, days)
  const { previous, accuracy, daily, total, correct, activeDays, weak } = data
  const difference = accuracy !== null && previous.accuracy !== null ? accuracy - previous.accuracy : null
  const { common, gained, lost } = data.learning
  const max = Math.max(1, ...daily.map((d) => d.total))
  const priorLabel = days === 1 ? 'ayer' : `los ${days} días anteriores`
  return (
    <main className="wide dashboard">
      <div className="section-head">
        <div>
          <h1>Panel familiar</h1>
          <p>
            {synced
              ? 'Actividad sincronizada'
              : progress.childName
                ? `Actividad de ${progress.childName}`
                : 'Actividad en este dispositivo'}{' '}
            · {date.format(daily[0].date)}
            {days > 1 && ' – ' + date.format(daily[days - 1].date)}
          </p>
        </div>
        <div className="filters" aria-label="Periodo">
          {[1, 7, 30].map((period) => (
            <button key={period} aria-pressed={days === period} onClick={() => setDays(period)}>
              {period === 1 ? 'Hoy' : period + ' días'}
            </button>
          ))}
        </div>
      </div>
      <div className="metrics">
        <div className="panel">
          <CalendarCheck />
          <h3>Días de práctica</h3>
          <strong>
            {activeDays} / {days}
          </strong>
          <p>{daily[days - 1].total ? 'Hoy ya ha practicado' : 'Hoy sin ejercicios individuales'}</p>
        </div>
        <div className="panel">
          <Gamepad2 />
          <h3>Partidas terminadas</h3>
          <strong>{data.completed}</strong>
          <p>{data.sessions.length - data.completed} sin terminar</p>
        </div>
        <div className="panel">
          <CheckCircle2 />
          <h3>Respuestas</h3>
          <strong>{total}</strong>
          <p>
            {correct} {correct === 1 ? 'acierto' : 'aciertos'} · {total - correct} {total - correct === 1 ? 'fallo' : 'fallos'}
          </p>
        </div>
        <div className="panel">
          <Crosshair />
          <h3>Precisión</h3>
          <strong>{percent(accuracy)}</strong>
          <p>
            {difference === null
              ? 'Sin datos para comparar'
              : `${difference > 0 ? '+' : ''}${difference} puntos frente a ${priorLabel} (${percent(previous.accuracy)})`}
          </p>
        </div>
      </div>

      <section className="panel learning">
        <h2>¿Qué ha cambiado al primer intento?</h2>
        {data.firstAttempts.total > 0 && (
          <p>
            En este periodo acertó a la primera{' '}
            <strong>
              {data.firstAttempts.correct} de {data.firstAttempts.total} operaciones distintas
            </strong>{' '}
            de las tablas del 2 al 10.
          </p>
        )}
        {common ? (
          <>
            <p>
              Los dos periodos tienen{' '}
              <strong>
                {common} de las {FACT_COUNT} operaciones en común
              </strong>
              . Comparamos solo la primera respuesta a cada una en ambos periodos, sin reintentos.
            </p>
            <div className="details">
              <span className="complete">{gained.length} de fallo a acierto</span>
              <span className="miss">{lost.length} de acierto a fallo</span>
              <span>{common - gained.length - lost.length} sin cambios</span>
            </div>
            {gained.length > 0 && (
              <p>
                <strong>Ahora acierta</strong> · {gained.join(', ')}
              </p>
            )}
            {lost.length > 0 && (
              <p>
                <strong>Conviene repasar</strong> · {lost.join(', ')}
              </p>
            )}
          </>
        ) : (
          <p>
            Cuando se practique una misma operación en este periodo y en el anterior, podrás comparar el primer intento de cada
            uno.
          </p>
        )}
      </section>
      <div className="insights">
        <section className="panel">
          <h2>Práctica diaria</h2>
          <div className="legend">
            <span>Aciertos</span>
            <span>Fallos</span>
          </div>
          {total ? (
            <div className={'bars days-' + days}>
              {daily.map((d) => (
                <div
                  key={d.date}
                  aria-label={`${date.format(d.date)}, ${d.correct} aciertos de ${d.total}`}
                  title={`${date.format(d.date)} · ${d.correct} de ${d.total} aciertos`}
                >
                  <div className="track">
                    <div style={{ height: (d.total / max) * 100 + '%' }}>
                      <b>{d.total || ''}</b>
                      <i style={{ height: (d.correct / (d.total || 1)) * 100 + '%' }} />
                    </div>
                  </div>
                  <small>{days === 30 ? new Date(d.date).getDate() : weekday.format(d.date)}</small>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty">
              <CalendarCheck />
              Sin respuestas individuales en este periodo.
            </div>
          )}
        </section>
        <section className="panel">
          <h2>Para reforzar</h2>
          {weak.length ? (
            <>
              <p>Operaciones con más fallos en este periodo.</p>
              {weak.map((f) => (
                <div className="fact" key={f.a + 'x' + f.b}>
                  <strong>
                    {f.a} × {f.b} = {f.a * f.b}
                  </strong>
                  <span>
                    {f.total - f.correct} de {f.total} con error
                  </span>
                  <button onClick={() => onNavigate({ name: 'practice', table: f.a })} aria-label={`Practicar tabla del ${f.a}`}>
                    <ArrowRight size={17} />
                  </button>
                </div>
              ))}
            </>
          ) : (
            <p>
              {total
                ? '¡Todas las respuestas han sido correctas!'
                : 'Aquí verás las multiplicaciones que necesitan más práctica.'}
            </p>
          )}
          <button className="link" onClick={() => onNavigate({ name: 'smart-review' })}>
            Abrir repaso inteligente <ArrowRight size={17} />
          </button>
        </section>
      </div>
      <section className="panel">
        <h2>Precisión por tabla</h2>
        <p>
          Cada operación cuenta en las dos tablas que la forman y una sola vez en el total. La cobertura indica cuántas de las{' '}
          {TABLES.length}
          multiplicaciones se han trabajado.
        </p>
        <div className="table-report">
          {data.tables.map((t) => (
            <div key={t.table}>
              <b>Tabla del {t.table}</b>
              <div>
                <span style={{ width: (t.accuracy ?? 0) + '%' }} />
              </div>
              <strong>{percent(t.accuracy)}</strong>
              <small>
                {t.total ? `${t.correct}/${t.total} aciertos · Cobertura ${t.coverage}/${TABLES.length}` : 'Sin practicar'}
              </small>
            </div>
          ))}
        </div>
      </section>
      <History recent={data.sessions} history={progress.history} key={days} />
      <p className="notes">
        Cada respuesta de juego cuenta, incluidos los reintentos. Las sumas de las pistas no puntúan. Parejas y Duelo solo cuentan
        como partidas. La comparación de precisión puede variar según la dificultad, el juego y el número de respuestas.
      </p>
    </main>
  )
}

export function Achievements({ progress, onNavigate }: Props) {
  const stars = totalStars(progress.tableStars)
  const wins = Object.values(progress.raceWins).reduce((sum, s) => sum + s, 0)
  const facts = Object.values(progress.facts)
  const correct = facts.reduce((n, f) => n + f.correct, 0)
  return (
    <main className="wide dashboard">
      <div className="section-head">
        <div>
          <h1>Mi progreso</h1>
          <p>Practica cada tabla sin fallos para ganar sus tres estrellas.</p>
        </div>
        <button className="link" onClick={() => onNavigate({ name: 'settings' })}>
          {progress.childName || 'Añadir mi nombre'}
        </button>
      </div>
      <div className="metrics">
        {[
          [stars + ' / ' + TABLES.length * 3, 'Estrellas'],
          [correct, 'Aciertos totales'],
          [
            Object.keys(progress.facts).filter((key) => !key.startsWith('1x')).length + ' / ' + FACT_COUNT,
            'Operaciones distintas',
          ],
          [wins, 'Carreras ganadas'],
        ].map(([n, label]) => (
          <div className="panel" key={label}>
            <Trophy />
            <h3>{label}</h3>
            <strong>{n}</strong>
          </div>
        ))}
      </div>
      <Collection history={progress.history} />
      <section className="panel">
        <h2>Mis tablas</h2>
        <div className="awards">
          {TABLES.map((table) => (
            <button key={table} onClick={() => onNavigate({ name: 'practice', table })}>
              <strong>{table}</strong>
              <span aria-label={`${progress.tableStars[table] ?? 0} estrellas`}>
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    size={22}
                    fill="currentColor"
                    color={n <= (progress.tableStars[table] ?? 0) ? '#ffb819' : '#dbd8ee'}
                  />
                ))}
              </span>
            </button>
          ))}
        </div>
      </section>
      <section className="panel">
        <h2>Mis récords</h2>
        <p>Contrarreloj · {progress.timeAttackBest} aciertos</p>
        <p>¿Verdad o mentira? · {progress.trueFalseBest} aciertos</p>
        <p>Si cambias el orden de los factores, la operación cuenta una sola vez. Por ejemplo, 2 × 3 y 3 × 2 cuentan juntas.</p>
      </section>
    </main>
  )
}
