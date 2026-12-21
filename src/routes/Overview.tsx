import { useQuery } from '@tanstack/react-query'
import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { GameGroup } from '@/components/GameRow'
import { Card, ErrorState, Headshot, Loading, Logo } from '@/components/ui'
import { getLeaders, getStandings, type Game, type LeaderCategory, type LeagueId, type StandingGroup, type StandingRow } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { sectionPath, useLeague, type Section } from '@/lib/sports'
import { currentWeekQuery } from './Scores'
import { LEADER_ORDER } from './Stats'

const gameHref = (g: Game) => `/${g.league}/game/${g.id}`

/** A sport at a glance: this week's or today's games, the top of the standings, and the stat leaders. */
export function OverviewPage() {
  const league = useLeague()
  return (
    <div key={league} className="space-y-4 pb-6 lg:pt-2">
      <Games league={league} />
      <div className="grid gap-4 px-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:px-0">
        <Standings league={league} />
        <Leaders league={league} />
      </div>
    </div>
  )
}

function More({ league, section, children }: { league: LeagueId; section: Section; children: ReactNode }) {
  return (
    <Link to={sectionPath(league, section)} className="flex items-center gap-0.5 text-[12px] text-muted transition-colors hover:text-fg">
      {children}
      <ChevronRight size={14} />
    </Link>
  )
}

/** Live games first, then the next to start, then the latest finals; six at most. */
function Games({ league }: { league: LeagueId }) {
  const q = useQuery(currentWeekQuery(league))
  if (q.isPending) return <div className="px-3 pt-4 lg:px-0"><Loading rows={3} /></div>
  if (q.isError) return <div className="px-3 pt-4 lg:px-0"><ErrorState error={q.error} retry={q.refetch} /></div>
  const all = q.data.games
  const live = all.filter((g) => g.state === 'in')
  const next = all.filter((g) => g.state === 'pre').sort((a, b) => a.date.localeCompare(b.date))
  const done = all.filter((g) => g.state === 'post').sort((a, b) => b.date.localeCompare(a.date))
  const games = [...live, ...next, ...done].slice(0, 6)
  const title = live.length ? `${live.length} live` : league === 'nba' ? 'Today' : 'This week'
  return (
    <GameGroup
      title={title}
      live={live.length > 0}
      games={games}
      href={gameHref}
      action={<More league={league} section="scores">{all.length > games.length ? `All ${all.length} games` : 'Scores'}</More>}
    />
  )
}

const record = (league: LeagueId, r: StandingRow) => {
  if (league === 'cfb') return r.stats.overall ?? ''
  const t = Number(r.stats.ties ?? 0)
  return `${r.stats.wins ?? 0}-${r.stats.losses ?? 0}${t ? `-${t}` : ''}`
}

/** Top of each conference by seed; college shows each conference's leader instead. */
function Standings({ league }: { league: LeagueId }) {
  const q = useQuery({ queryKey: ['standings', league], queryFn: () => getStandings(league), staleTime: 5 * 60_000 })
  const { isFav } = useFavorites()
  const Row = ({ r, n, label }: { r: StandingRow; n?: number; label?: string }) => (
    <li>
      <Link to={`/${league}/team/${r.team.id}`} className="flex items-center gap-2.5 px-4 py-2 text-[13px] transition-colors hover:bg-hover">
        {n != null && <span className="w-3.5 text-right font-mono text-[11px] text-faint">{n}</span>}
        <Logo src={r.team.logo} alt="" size={18} />
        <span className="min-w-0 flex-1 truncate font-medium">
          {r.team.name}
          {isFav(league, r.team.id) && <span className="ml-1 text-[9px] text-muted">★</span>}
        </span>
        {label && <span className="max-w-[45%] truncate text-[12px] text-faint">{label}</span>}
        <span className="w-12 text-right font-mono text-[12px] text-fg-2 tabular-nums">{record(league, r)}</span>
      </Link>
    </li>
  )
  const top = (c: StandingGroup, n: number) =>
    c.groups
      .flatMap((g) => g.rows)
      .sort((a, b) => Number(a.stats.playoffSeed ?? 99) - Number(b.stats.playoffSeed ?? 99) || Number(b.stats.winPercent ?? 0) - Number(a.stats.winPercent ?? 0))
      .slice(0, n)

  return (
    <Card className="self-start" title={league === 'cfb' ? 'Conference leaders' : 'Standings'} action={<More league={league} section="standings">Full standings</More>}>
      {q.isPending && <div className="px-4 pb-4"><Loading rows={4} /></div>}
      {q.isError && <div className="px-4 pb-4"><ErrorState error={q.error} retry={q.refetch} /></div>}
      {q.data &&
        (league === 'cfb' ? (
          <ol className="divide-y divide-line border-t border-line pb-1">
            {q.data.slice(0, 10).map((c) => top(c, 1).map((r) => <Row key={c.name} r={r} label={c.short} />))}
          </ol>
        ) : (
          <div className="grid border-t border-line sm:grid-cols-2 sm:divide-x sm:divide-line">
            {q.data.map((c) => (
              <div key={c.name} className="pb-1">
                <h3 className="px-4 pt-3 pb-1 font-mono text-[11px] text-faint">{c.short}</h3>
                <ol>
                  {top(c, league === 'nfl' ? 7 : 6).map((r, i) => (
                    <Row key={r.team.id} r={r} n={i + 1} />
                  ))}
                </ol>
              </div>
            ))}
          </div>
        ))}
    </Card>
  )
}

/** The season leader in the first few stat categories. */
function Leaders({ league }: { league: LeagueId }) {
  const q = useQuery({ queryKey: ['leaders', league], queryFn: () => getLeaders(league), staleTime: 30 * 60_000 })
  const cats = q.data ? LEADER_ORDER[league].map((n) => q.data.find((c) => c.name === n)).filter((c): c is LeaderCategory => !!c?.leaders.length).slice(0, 6) : []
  return (
    <Card title="Leaders" action={<More league={league} section="stats">All stats</More>} className="self-start">
      {q.isPending && <div className="px-4 pb-4"><Loading rows={4} /></div>}
      {q.isError && <div className="px-4 pb-4"><ErrorState error={q.error} retry={q.refetch} /></div>}
      <ul className="divide-y divide-line border-t border-line">
        {cats.map((c) => {
          const l = c.leaders[0]
          return (
            <li key={c.name}>
              <Link to={`/${league}/player/${l.athlete.id}`} className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-hover">
                <Headshot src={l.athlete.headshot} alt="" size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] text-faint">{c.label}</span>
                  <span className="flex items-center gap-1.5 truncate text-[13px] font-medium">
                    {l.athlete.name}
                    <Logo src={l.team?.logo} alt="" size={14} />
                    <span className="text-[11px] font-normal text-faint">{l.team?.abbr}</span>
                  </span>
                </span>
                <span className="font-mono text-[18px] font-semibold tracking-tight tabular-nums">{l.value}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
