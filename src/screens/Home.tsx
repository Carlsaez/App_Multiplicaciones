import { totalStars } from '../lib/tables'
import { useState } from 'react'
import {
  ArrowRight,
  Play,
  Star,
  Settings,
  Gamepad2,
  ChartNoAxesColumn,
  Trophy,
  Zap,
  UsersRound,
  Shapes,
  BookOpen,
  Flame,
} from 'lucide-react'
import type { ProgressState } from '../lib/storage'
import { gameNames, correctToday, dailyGoal, type Game } from '../lib/activity'
import type { Screen } from '../App'

interface Props {
  progress: ProgressState
  onNavigate: (screen: Screen) => void
}

export function Header({ progress, page, onNavigate }: Props & { page: Screen['name'] }) {
  const stars = totalStars(progress.tableStars)
  return (
    <header className="topbar">
      <div className="wide">
        <button className="brand" onClick={() => onNavigate({ name: 'home' })}>
          <img src="/art/numi.svg" alt="" />
          <span>
            Tablas <b>Mágicas</b>
          </span>
        </button>
        <nav aria-label="Principal">
          {(
            [
              ['home', Gamepad2, 'Jugar'],
              ['progress', Trophy, 'Mi progreso'],
              ['family', ChartNoAxesColumn, 'Familia'],
            ] as const
          ).map(([name, Icon, text]) => (
            <button key={name} onClick={() => onNavigate({ name })} aria-current={page === name ? 'page' : undefined}>
              <Icon />
              {text}
            </button>
          ))}
        </nav>
        <div className="quick">
          <button
            className="star-count"
            aria-label={`${stars} estrellas. Mi progreso`}
            onClick={() => onNavigate({ name: 'progress' })}
          >
            <Star fill="#ffcd27" stroke="#f59c08" />
            {stars}
          </button>
          <button className="gear" onClick={() => onNavigate({ name: 'settings' })} aria-label="Ajustes">
            <Settings />
          </button>
        </div>
      </div>
    </header>
  )
}

const filters = [
  ['Todos', Shapes],
  ['Aprender', BookOpen],
  ['Retos', Zap],
  ['En pareja', UsersRound],
] as const
const games: [Game, Screen, number, string, string, string][] = [
  ['practice', { name: 'practice-picker' }, 1, 'Elige una tabla del 2 al 10', '#c4b4ff', '#7651ed'],
  ['dragons', { name: 'challenge-picker', kind: 'dragons' }, 2, 'Haz que se abra el huevo', '#a3e6ff', '#077fc6'],
  ['garden', { name: 'garden', table: 'mix' }, 1, 'Planta un jardín de flores', '#a6f1d0', '#008e71'],
  ['pixels', { name: 'challenge-picker', kind: 'pixels' }, 1, 'Pinta el dibujo secreto', '#ffccdf', '#d84f89'],
  ['balloons', { name: 'challenge-picker', kind: 'balloons' }, 2, 'Pincha el globo correcto', '#a2e3ff', '#1685d8'],
  ['memory', { name: 'memory-picker' }, 1, 'Une operación y resultado', '#ffcedf', '#e9508b'],
  ['time-attack', { name: 'time-attack' }, 2, '¡Tienes 60 segundos!', '#ffe090', '#eb8808'],
  ['hidden', { name: 'hidden-picker' }, 1, 'Descubre el factor que falta', '#9cebd9', '#099e91'],
  ['race', { name: 'race' }, 2, 'Llega primero a la meta', '#ffb8a4', '#ed604e'],
  ['treasure', { name: 'challenge-picker', kind: 'treasure' }, 2, 'Elige la llave correcta', '#c4bcff', '#8053d8'],
  ['bingo', { name: 'bingo-picker' }, 2, 'Completa tu cartón', '#a8ddff', '#248ace'],
  ['smart-review', { name: 'smart-review' }, 1, 'Refuerza lo que te cuesta', '#ffcedf', '#d84f89'],
  ['sequence', { name: 'challenge-picker', kind: 'sequence' }, 1, 'Completa la serie', '#ffe29b', '#e0840b'],
  ['true-false', { name: 'true-false' }, 2, 'Decide si es correcto', '#abedca', '#099c68'],
  ['duel', { name: 'duel' }, 3, 'Dos en la misma pantalla', '#bfcaff', '#595fe2'],
]

export function Home({ progress, onNavigate }: Props) {
  const [filter, setFilter] = useState(0)
  const correct = correctToday(progress.history)
  const done = correct >= dailyGoal
  return (
    <main className="wide lobby">
      <section className="hero">
        <div className="constellation" />
        <img className="hero-numi" src="/art/numi.svg" alt="Numi" />
        <div className="hero-content">
          <div className="daily">
            <Flame fill="#ffca31" stroke="#ffca31" size={20} /> Reto diario
          </div>
          <h1>{done ? '¡Reto conseguido!' : progress.childName ? `¡Hola, ${progress.childName}!` : '¡Vamos a jugar!'}</h1>
          <p>
            {done
              ? `¡Ya llevas ${correct} aciertos hoy! Sigue practicando.`
              : `Acierta ${dailyGoal} multiplicaciones para completar el reto.`}
          </p>
          <div className="daily-actions">
            <button onClick={() => onNavigate({ name: 'daily' })}>
              <Play size={20} fill="currentColor" />
              {done ? 'Seguir jugando' : correct ? 'Continuar reto' : 'Empezar reto'}
            </button>
            <div className="goal">
              <span>
                <i style={{ width: Math.min((correct / dailyGoal) * 100, 100) + '%' }} />
              </span>
              {Math.min(correct, dailyGoal)} / {dailyGoal}
            </div>
          </div>
        </div>
      </section>
      <button className="exam-entry" onClick={() => onNavigate({ name: 'exam' })}>
        <strong>📝 Exámenes</strong><span>¿Qué tablas te sabes? →</span>
      </button>
      <div className="game-tools">
        <h2>Elige un juego</h2>
        <div className="filters">
          {filters.map(([label, Icon], i) => (
            <button key={label} aria-pressed={i === filter} onClick={() => setFilter(i)}>
              <Icon size={18} />
              {label}
            </button>
          ))}
        </div>
      </div>
      <section className="catalog" aria-label="Juegos">
        {games
          .filter(([, , group]) => !filter || group === filter)
          .map(([id, screen, , subtitle, bg, color]) => (
            <button className="game" key={id} onClick={() => onNavigate(screen)}>
              <div className="scene" style={{ backgroundColor: bg }}>
                <img src={`/art/${id}.svg`} alt="" />
                {['dragons', 'garden', 'pixels'].includes(id) && <span className="new">Nuevo</span>}
              </div>
              <div className="game-copy">
                <div>
                  <h3>{gameNames[id]}</h3>
                  <span>{subtitle}</span>
                </div>
                <i style={{ color }}>
                  <ArrowRight size={17} strokeWidth={3} />
                </i>
              </div>
            </button>
          ))}
      </section>
    </main>
  )
}
