import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { SportPage } from '@/components/SportPage'
import { ErrorState, Headshot, Loading, rowLine, Section } from '@/components/ui'
import { getLeaders, headshot, type LeaderCategory, type LeagueId } from '@/lib/espn'
import { sentence } from '@/lib/football'
import { useLeague } from '@/lib/sports'

/** The categories worth showing, in order, three to a row. Anything else the feed sends is left out. */
const FOOTBALL = [
  'passingYards',
  'rushingYards',
  'receivingYards',
  'sacks',
  'interceptions',
  'totalTackles',
  'passingTouchdowns',
  'rushingTouchdowns',
  'receivingTouchdowns',
  'receptions',
  'totalTouchdowns',
  'passesDefended',
]
const LEADER_ORDER: Record<LeagueId, string[]> = {
  nfl: FOOTBALL,
  cfb: FOOTBALL,
  nba: ['pointsPerGame', 'reboundsPerGame', 'assistsPerGame', 'stealsPerGame', 'blocksPerGame', 'fieldGoalPercentage', '3PointsMadePerGame', 'FreeThrowPct', 'doubleDouble'],
}

/** Clearer than ESPN's own names. */
const LABELS: Record<string, string> = {
  fieldGoalPercentage: 'Field goal %',
  '3PointsMadePerGame': '3-pointers per game',
  FreeThrowPct: 'Free throw %',
  doubleDouble: 'Double-doubles',
}

export function StatsPage() {
  const league = useLeague()
  const q = useQuery({ queryKey: ['leaders', league], queryFn: () => getLeaders(league), staleTime: 30 * 60_000 })
  const cats = q.data ? LEADER_ORDER[league].map((n) => q.data.find((c) => c.name === n)).filter((c): c is LeaderCategory => !!c?.leaders.length) : []
  return (
    <SportPage league={league} section="stats">
      {q.isPending && <Loading rows={6} />}
      {q.isError && <ErrorState error={q.error} retry={q.refetch} />}
      <div className="grid gap-x-column gap-y-8 md:grid-cols-2 lg:grid-cols-3 lg:gap-y-11">
        {cats.map((c) => (
          <Category key={c.name} cat={c} league={league} />
        ))}
      </div>
    </SportPage>
  )
}

/** "4016" → "4,016". */
const number = (v: string) => (/^\d{4,}$/.test(v) ? Number(v).toLocaleString() : v)

function Category({ cat, league }: { cat: LeaderCategory; league: LeagueId }) {
  const [top, ...rest] = cat.leaders
  return (
    <Section title={LABELS[cat.name] ?? sentence(cat.label)}>
      <Link to={`/${league}/player/${top.athlete.id}`} className={`flex items-end gap-4 pt-3.5 hover:border-ink ${rowLine}`}>
        <Headshot src={headshot(league, top.athlete.id, 192)} className="h-24 w-[132px]" />
        <span className="min-w-0 pb-3">
          <span className="display block text-stat">{number(top.value)}</span>
          <span className="block truncate font-semibold">{top.athlete.name}</span>
          <span className="text-small text-mute">{top.team?.abbr}</span>
        </span>
      </Link>
      {rest.length > 0 && (
        <ol start={2}>
          {rest.map((l, i) => (
            <li key={l.athlete.id} className={`hover:border-ink ${rowLine}`}>
              <Link to={`/${league}/player/${l.athlete.id}`} className="flex h-[37px] items-center gap-2">
                <span className="w-5 shrink-0 text-small text-mute">{i + 2}</span>
                <span className="truncate">{l.athlete.name}</span>
                <span className="shrink-0 text-small text-mute">{l.team?.abbr}</span>
                <b className="display ml-auto text-row">{number(l.value)}</b>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </Section>
  )
}
