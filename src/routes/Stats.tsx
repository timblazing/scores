import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Card, ErrorState, Headshot, Loading, Logo } from '@/components/ui'
import { getLeaders, type LeaderCategory, type LeagueId } from '@/lib/espn'
import { useLeague } from '@/lib/sports'

/** The categories worth a card, in order. Anything else the feed sends is left out. */
export const LEADER_ORDER: Record<LeagueId, string[]> = {
  nfl: ['passingYards', 'rushingYards', 'receivingYards', 'passingTouchdowns', 'rushingTouchdowns', 'receivingTouchdowns', 'receptions', 'totalTackles', 'sacks', 'interceptions'],
  cfb: ['passingYards', 'rushingYards', 'receivingYards', 'passingTouchdowns', 'rushingTouchdowns', 'receivingTouchdowns', 'receptions', 'totalTackles', 'sacks', 'interceptions'],
  nba: ['pointsPerGame', 'reboundsPerGame', 'assistsPerGame', 'stealsPerGame', 'blocksPerGame', 'fieldGoalPercentage', '3PointPct', 'freeThrowPct'],
}

export function StatsPage() {
  const league = useLeague()
  const q = useQuery({ queryKey: ['leaders', league], queryFn: () => getLeaders(league), staleTime: 30 * 60_000 })
  const cats = q.data ? LEADER_ORDER[league].map((n) => q.data.find((c) => c.name === n)).filter((c): c is LeaderCategory => !!c?.leaders.length) : []
  return (
    <div>
      <div className="px-3 pt-4 lg:px-0 lg:pt-6">
        {q.isPending && <Loading rows={6} />}
        {q.isError && <ErrorState error={q.error} retry={q.refetch} />}
        {q.data && (
          <div className="grid gap-4 md:grid-cols-2">
            {cats.map((c) => (
              <Category key={c.name} cat={c} league={league} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function Category({ cat, league }: { cat: LeaderCategory; league: LeagueId }) {
  const [top, ...rest] = cat.leaders
  return (
    <Card title={cat.label} className="overflow-hidden">
      <Link to={`/${league}/player/${top.athlete.id}`} className="flex items-center gap-3 px-4 pt-1 pb-3.5 transition-colors hover:bg-hover">
        <span className="w-4 text-center font-mono text-[11px] font-medium text-fg-2">1</span>
        <Headshot src={top.athlete.headshot} name={top.athlete.name} alt="" size={48} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold leading-snug">{top.athlete.name}</span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[12px] text-faint">
            <Logo src={top.team?.logo} alt="" size={14} />
            <span>{top.team?.abbr}</span>
            {top.athlete.position && <span>· {top.athlete.position}</span>}
          </span>
        </span>
        <span className="font-mono text-[22px] font-semibold tracking-tight tnum">{top.value}</span>
      </Link>
      <ol className="divide-y divide-line border-t border-line">
        {rest.map((l, i) => (
          <li key={l.athlete.id}>
            <Link to={`/${league}/player/${l.athlete.id}`} className="flex items-center gap-3 px-4 py-2 transition-colors hover:bg-hover">
              <span className="w-4 text-center font-mono text-[11px] text-faint tnum">{i + 2}</span>
              <Headshot src={l.athlete.headshot} name={l.athlete.name} alt="" size={30} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-medium leading-tight text-fg">{l.athlete.name}</span>
                <span className="mt-0.5 flex items-center gap-1 text-[11.5px] text-faint">
                  <Logo src={l.team?.logo} alt="" size={12} />
                  <span>{l.team?.abbr}</span>
                  {l.athlete.position && <span>· {l.athlete.position}</span>}
                </span>
              </span>
              <span className="shrink-0 font-mono text-[14px] font-medium tnum text-fg-2">{l.value}</span>
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  )
}
