import clsx from 'clsx'
import { Link } from 'react-router'
import type { Game, LeagueId } from '@/lib/espn'
import { sentence } from '@/lib/football'
import { leaderText } from '@/lib/gameText'
import { Empty, rowLine, Section } from '../ui'
import { SplitBar } from './SplitBar'
import { forSide } from './teams'

type Any = any

/** Each team's best in a category, on one row. */
export function Leaders({ raw, game, title }: { raw: Any; game: Game; title: string }) {
  const away = forSide(raw.leaders, game.away)
  const home = forSide(raw.leaders, game.home)
  const cats: string[] = (away?.leaders ?? home?.leaders ?? []).filter((c: Any) => c.leaders?.length).map((c: Any) => c.name)
  if (!cats.length) return null
  const pick = (t: Any, name: string) => t?.leaders?.find((c: Any) => c.name === name)
  return (
    <Section title={title}>
      {cats.slice(0, 5).map((name) => {
        const a = pick(away, name)
        const h = pick(home, name)
        return (
          <div key={name} className={`relative grid grid-cols-2 gap-x-3 py-row ${rowLine}`}>
            <Leader league={game.league} l={a?.leaders?.[0]} />
            <span className="absolute top-row left-1/2 -translate-x-1/2 text-small leading-6 text-mute">{sentence((a ?? h)?.displayName ?? '')}</span>
            <Leader league={game.league} l={h?.leaders?.[0]} right />
          </div>
        )
      })}
    </Section>
  )
}

/** One number, who has it and the rest of their line, in half the row. The stat's name sits between the numbers. */
function Leader({ l, right, league }: { l: Any; right?: boolean; league: LeagueId }) {
  if (!l) return <span />
  const { value, name, position, line } = leaderText(l)
  return (
    <Link to={`/${league}/player/${l.athlete?.id}`} className={clsx('text-small hover:opacity-85', right ? 'justify-self-end text-right' : 'justify-self-start')}>
      <b className="display block text-points">{value}</b>
      <span className="block">
        {name} {position && <span className="text-mute">{position}</span>}
      </span>
      {line && <span className="block text-mute tnum">{line}</span>}
    </Link>
  )
}

const num = (s: string) => Number(String(s).match(/-?\d+(\.\d+)?/)?.[0] ?? NaN)

const LOWER_IS_BETTER = /turnover|penalt|sack|interception|fumble|foul|lost/i

export function TeamStats({ raw, game }: { raw: Any; game: Game }) {
  const away = forSide(raw.boxscore?.teams, game.away)
  const home = forSide(raw.boxscore?.teams, game.home)
  if (!away?.statistics?.length || !home?.statistics?.length) return <Empty>No team stats yet.</Empty>
  // ESPN repeats some labels; the first is the one to show.
  const byLabel = new Map<string, Any>()
  for (const s of away.statistics) if (!byLabel.has(s.label)) byLabel.set(s.label, s)
  const stats = [...byLabel.values()].filter((s) => !/technical|flagrant|team turnovers/i.test(s.label))
  return (
    <section>
      <div className="flex justify-between border-b border-line pb-2">
        {[game.away, game.home].map((side) => (
          <h2 key={side.id} className="display text-row">
            {side.name}
          </h2>
        ))}
      </div>
      <div className="gap-x-column lg:columns-2">
        {stats.map((s, i) => (
          <StatBar key={s.label} endsColumn={i === Math.ceil(stats.length / 2) - 1} label={sentence(s.label)} away={s.displayValue} home={home.statistics.find((x: Any) => x.name === s.name)?.displayValue ?? '–'} />
        ))}
      </div>
    </section>
  )
}

/** One stat for both teams, the better side in white. `endsColumn` marks the last one on the left when they sit in two columns. */
function StatBar({ label, away, home, endsColumn }: { label: string; away: string; home: string; endsColumn: boolean }) {
  const a = num(away)
  const h = num(home)
  const comparable = a + h > 0
  const better = comparable ? (LOWER_IS_BETTER.test(label) ? h - a : a - h) : 0
  const value = (wins: boolean) => clsx('display text-row', !wins && 'text-mute')
  return (
    <div className={clsx('break-inside-avoid pt-2.5 pb-3', rowLine, endsColumn && 'lg:border-transparent')}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className={value(better >= 0)}>{away}</span>
        <span className="truncate text-small text-mute">{label}</span>
        <span className={value(better <= 0)}>{home}</span>
      </div>
      <SplitBar away={comparable ? a : 0} home={comparable ? h : 0} better={better} />
    </div>
  )
}
