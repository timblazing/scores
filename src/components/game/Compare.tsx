import clsx from 'clsx'
import { Link } from 'react-router'
import { headshot, type Game, type LeagueId } from '@/lib/espn'
import { Card, Headshot } from '../ui'
import { forSide } from './teams'

type Any = any

export function Leaders({ raw, game, title }: { raw: Any; game: Game; title: string }) {
  const away = forSide(raw.leaders, game.away)
  const home = forSide(raw.leaders, game.home)
  const cats: string[] = (away?.leaders ?? home?.leaders ?? []).filter((c: Any) => c.leaders?.length).map((c: Any) => c.name)
  if (!cats.length) return null
  const pick = (t: Any, name: string) => t?.leaders?.find((c: Any) => c.name === name)
  return (
    <Card title={title}>
      <div className="divide-y divide-line">
        {cats.slice(0, 5).map((name) => {
          const a = pick(away, name)
          const h = pick(home, name)
          return (
            <div key={name} className="px-4 py-2.5">
              <div className="mb-1.5 text-center text-[11px] text-ink-muted sm:text-[12px]">{(a ?? h)?.displayName}</div>
              <div className="flex items-center justify-between gap-3">
                <LeaderCell league={game.league} l={a?.leaders?.[0]} />
                <LeaderCell league={game.league} l={h?.leaders?.[0]} right />
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

function LeaderCell({ l, right, league }: { l: Any; right?: boolean; league: LeagueId }) {
  if (!l) return <div className="flex-1" />
  const a = l.athlete ?? {}
  return (
    <Link
      to={`/${league}/player/${a.id}`}
      className={clsx('flex min-w-0 flex-1 items-center gap-2.5', right && 'flex-row-reverse text-right')}
    >
      <Headshot src={headshot(league, a.id, 80)} alt={a.displayName} size={36} />
      <div className="min-w-0">
        <div className="score text-[19px] sm:text-[22px]">{l.mainStat?.value ?? l.displayValue}</div>
        <div className="mt-1 truncate text-[12px] font-medium sm:text-[13px]">{a.shortName ?? a.displayName}</div>
        <div className="truncate text-[11px] text-ink-muted">{l.summary || l.displayValue}</div>
      </div>
    </Link>
  )
}

const num = (s: string) => {
  const m = String(s).match(/-?\d+(\.\d+)?/)
  return m ? Number(m[0]) : NaN
}

const LOWER_IS_BETTER = /turnover|penalt|sack|interception|fumble|foul|lost/i

export function TeamStatsCompare({ raw, game, limit }: { raw: Any; game: Game; limit?: number }) {
  const away = forSide(raw.boxscore?.teams, game.away)
  const home = forSide(raw.boxscore?.teams, game.home)
  if (!away?.statistics?.length || !home?.statistics?.length) return null
  // ESPN repeats some labels; the first is the one to show.
  const byLabel = new Map<string, Any>()
  for (const s of away.statistics) if (!byLabel.has(s.label)) byLabel.set(s.label, s)
  const stats = [...byLabel.values()].filter((s) => !/technical|flagrant|team turnovers/i.test(s.label))
  return (
    <Card title="Team stats" action={<span className="font-mono text-[11px] text-ink-muted">{game.away.abbr} · {game.home.abbr}</span>}>
      <div className="space-y-3 px-4 pb-4">
        {stats.slice(0, limit).map((s) => (
          <StatBar key={s.label} label={s.label} away={s.displayValue} home={home.statistics.find((x: Any) => x.name === s.name)?.displayValue ?? '-'} />
        ))}
      </div>
    </Card>
  )
}

/** One stat for both teams, with bars growing out from the middle and the better side in white. */
function StatBar({ label, away, home }: { label: string; away: string; home: string }) {
  const a = num(away)
  const h = num(home)
  const comparable = a + h > 0
  const awayShare = comparable ? a / (a + h) : 0.5
  const lead = comparable ? (LOWER_IS_BETTER.test(label) ? h - a : a - h) : 0
  const value = (wins: boolean) => clsx('font-mono text-[13px]', wins ? 'text-ink' : 'text-ink-soft')
  const fill = (wins: boolean) => clsx('h-full rounded-full', wins ? 'bg-ink' : 'bg-ink-faint')
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className={value(lead > 0)}>{away}</span>
        <span className="truncate text-[12px] text-ink-soft">{label}</span>
        <span className={value(lead < 0)}>{home}</span>
      </div>
      <div className="flex h-1 gap-1">
        <div className="flex flex-1 justify-end overflow-hidden rounded-full bg-line">
          <div className={fill(lead > 0)} style={{ width: `${awayShare * 100}%` }} />
        </div>
        <div className="flex-1 overflow-hidden rounded-full bg-line">
          <div className={fill(lead < 0)} style={{ width: `${(1 - awayShare) * 100}%` }} />
        </div>
      </div>
    </div>
  )
}
