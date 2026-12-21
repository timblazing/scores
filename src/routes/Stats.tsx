import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Card, ErrorState, Headshot, Loading, Logo, PageHeader } from '@/components/ui'
import { getLeaders, type LeaderCategory, type LeagueId } from '@/lib/espn'
import { useLeague } from '@/lib/sports'

/** The categories worth a card, in order. Anything else the feed sends is left out. */
const ORDER: Record<LeagueId, string[]> = {
  nfl: ['passingYards', 'rushingYards', 'receivingYards', 'passingTouchdowns', 'rushingTouchdowns', 'receivingTouchdowns', 'receptions', 'totalTackles', 'sacks', 'interceptions'],
  cfb: ['passingYards', 'rushingYards', 'receivingYards', 'passingTouchdowns', 'rushingTouchdowns', 'receivingTouchdowns', 'receptions', 'totalTackles', 'sacks', 'interceptions'],
  nba: ['pointsPerGame', 'reboundsPerGame', 'assistsPerGame', 'stealsPerGame', 'blocksPerGame', 'fieldGoalPercentage', '3PointPct', 'freeThrowPct'],
}

export function StatsPage() {
  const league = useLeague()
  const q = useQuery({ queryKey: ['leaders', league], queryFn: () => getLeaders(league), staleTime: 30 * 60_000 })
  const cats = q.data ? ORDER[league].map((n) => q.data.find((c) => c.name === n)).filter((c): c is LeaderCategory => !!c?.leaders.length) : []
  return (
    <div>
      <PageHeader title="Stats" sub="Season leaders" />
      <div className="px-3 lg:px-0">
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
    <Card title={cat.label}>
      <Link to={`/${league}/player/${top.athlete.id}`} className="flex items-center gap-3 px-4 pt-1 pb-3 transition-colors hover:bg-hover">
        <Headshot src={top.athlete.headshot} alt="" size={48} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold">{top.athlete.name}</span>
          <span className="flex items-center gap-1.5 text-[12px] text-faint">
            <Logo src={top.team?.logo} alt="" size={14} />
            {top.team?.abbr}
            {top.athlete.position && <span>· {top.athlete.position}</span>}
          </span>
        </span>
        <span className="font-mono text-[22px] font-semibold tracking-tight tabular-nums">{top.value}</span>
      </Link>
      <ol className="divide-y divide-line border-t border-line">
        {rest.map((l, i) => (
          <li key={l.athlete.id}>
            <Link to={`/${league}/player/${l.athlete.id}`} className="flex items-center gap-3 px-4 py-2 text-[13px] transition-colors hover:bg-hover">
              <span className="w-3 font-mono text-[11px] text-faint">{i + 2}</span>
              <Logo src={l.team?.logo} alt="" size={18} />
              <span className="min-w-0 flex-1 truncate font-medium">{l.athlete.name}</span>
              <span className="text-[12px] text-faint">{l.team?.abbr}</span>
              <span className="w-14 text-right font-mono tabular-nums text-fg-2">{l.value}</span>
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  )
}
