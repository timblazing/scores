import clsx from 'clsx'
import { Link } from 'react-router'
import { headshot, type Game, type LeagueId } from '@/lib/espn'
import { sentence } from '@/lib/football'
import { Empty, Headshot, Section } from '../ui'
import { SplitBar } from './SplitBar'
import { forSide } from './teams'

type Any = any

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
          <div key={name} className="border-b border-line pt-2.5">
            <div className="text-center text-small text-mute">{sentence((a ?? h)?.displayName ?? '')}</div>
            <div className="grid grid-cols-2 gap-3">
              <Leader league={game.league} l={a?.leaders?.[0]} />
              <Leader league={game.league} l={h?.leaders?.[0]} right />
            </div>
          </div>
        )
      })}
    </Section>
  )
}

function Leader({ l, right, league }: { l: Any; right?: boolean; league: LeagueId }) {
  if (!l) return <div />
  const a = l.athlete ?? {}
  return (
    <Link to={`/${league}/player/${a.id}`} className={clsx('flex min-w-0 items-end gap-3 hover:opacity-85', right && 'flex-row-reverse text-right')}>
      <Headshot src={headshot(league, a.id, 128)} className="h-16 w-[72px] max-sm:hidden" />
      <div className="min-w-0 pb-2.5">
        <b className="display block text-section">{l.mainStat?.value ?? l.displayValue}</b>
        <span className="block truncate font-semibold">{a.shortName ?? a.displayName}</span>
        <span className="block truncate text-small text-mute">{l.summary || l.displayValue}</span>
      </div>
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
      <div className="flex justify-between border-b-2 border-ink pb-3">
        {[game.away, game.home].map((side) => (
          <h2 key={side.id} className="display text-section">
            {side.name}
          </h2>
        ))}
      </div>
      <div className="gap-x-column lg:columns-2">
        {stats.map((s) => (
          <StatBar key={s.label} label={sentence(s.label)} away={s.displayValue} home={home.statistics.find((x: Any) => x.name === s.name)?.displayValue ?? '–'} />
        ))}
      </div>
    </section>
  )
}

/** One stat for both teams, the better side in white. */
function StatBar({ label, away, home }: { label: string; away: string; home: string }) {
  const a = num(away)
  const h = num(home)
  const comparable = a + h > 0
  const better = comparable ? (LOWER_IS_BETTER.test(label) ? h - a : a - h) : 0
  const value = (wins: boolean) => clsx('display text-row', !wins && 'text-mute')
  return (
    <div className="break-inside-avoid border-b border-line pt-2.5 pb-3">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className={value(better >= 0)}>{away}</span>
        <span className="truncate text-small text-mute">{label}</span>
        <span className={value(better <= 0)}>{home}</span>
      </div>
      <SplitBar away={comparable ? a : 0} home={comparable ? h : 0} better={better} />
    </div>
  )
}
