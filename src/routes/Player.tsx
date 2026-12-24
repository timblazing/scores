import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { BarChart } from '@/components/BarChart'
import { gameHref } from '@/components/GameRow'
import { PageTop } from '@/components/PageTop'
import { LeadCell, LeadHeading, StatCells, StatTable } from '@/components/StatTable'
import { Empty, ErrorState, Fact, Headshot, injuryTone, Loading, PageTitle, Section, Stats, Story, TabBar, Tabs } from '@/components/ui'
import { getAthlete, getAthleteGamelog, getAthleteOverview, headshot, type LeagueId } from '@/lib/espn'
import { sentence } from '@/lib/football'
import { shortDate, ymd } from '@/lib/format'
import { QUIET_SKY } from '@/lib/skies'
import { useIsDesktop } from '@/lib/useMedia'
import { teamsSky } from '../../shared/teamSky'

type Any = any
type Tab = 'overview' | 'log' | 'news'

export function PlayerPage() {
  const { league, id } = useParams() as { league: LeagueId; id: string }
  return <Player key={`${league}:${id}`} league={league} id={id} />
}

function Player({ league, id }: { league: LeagueId; id: string }) {
  const athlete = useQuery({ queryKey: ['athlete', league, id], queryFn: () => getAthlete(league, id), staleTime: 10 * 60_000 })
  const overview = useQuery({ queryKey: ['athlete-ov', league, id], queryFn: () => getAthleteOverview(league, id), staleTime: 5 * 60_000 })
  const log = useQuery({ queryKey: ['gamelog', league, id], queryFn: () => getAthleteGamelog(league, id), staleTime: 5 * 60_000 })
  const [tab, setTab] = useState<Tab>('overview')

  if (!athlete.data)
    return (
      <>
        <PageTop sky={QUIET_SKY} back={{}} />
        {athlete.isError ? <ErrorState error={athlete.error} retry={athlete.refetch} /> : <Loading />}
      </>
    )

  const a = athlete.data
  const injury = a.injuries?.[0]
  const team = a.team && (league === 'cfb' ? a.team.location : a.team.name)

  return (
    <>
      <PageTop sky={a.team?.color ? teamsSky([`#${a.team.color}`]) : QUIET_SKY} back={{}} photo className="items-end gap-[22px] max-lg:text-center lg:flex">
        <Headshot key={id} src={headshot(league, id, 320)} className="h-[146px] w-[200px] max-lg:mx-auto max-lg:mb-3 lg:h-40 lg:w-[220px]" />
        <div className="min-w-0 lg:pb-3">
          <PageTitle long={a.displayName?.length > 14}>{a.displayName}</PageTitle>
          <p className="mt-1 text-tab text-mute">
            {a.team && (
              <>
                <Link to={`/${league}/team/${a.team.id}`} className="hover:text-ink">
                  {team}
                </Link>
                {', '}
              </>
            )}
            {[a.jersey && `#${a.jersey}`, a.position?.displayName?.toLowerCase()].filter(Boolean).join(', ')}
          </p>
          {injury?.status && <p className={clsx('text-tab font-semibold', injuryTone(injury.status))}>{[injury.status, injury.details?.type?.toLowerCase()].filter(Boolean).join(', ')}</p>}
        </div>
        <div className="max-lg:mt-[18px] lg:ml-auto lg:pb-3">
          <Stats items={seasonStats(a.statsSummary?.statistics ?? [])} />
        </div>
      </PageTop>
      <TabBar>
        <Tabs
          label={a.displayName}
          value={tab}
          onChange={setTab}
          options={[
            { value: 'overview', label: 'Overview' },
            { value: 'log', label: 'Game log' },
            { value: 'news', label: 'News' },
          ]}
        />
      </TabBar>
      {tab === 'overview' && (
        <div className="grid gap-x-column gap-y-8 lg:grid-cols-2">
          <div className="min-w-0 space-y-8">
            <GameBars league={league} log={log.data} position={a.position?.abbreviation} />
            {overview.isPending && <Loading rows={2} />}
            {overview.data?.statistics && <SeasonSplits stats={overview.data.statistics} />}
          </div>
          <div className="min-w-0 space-y-8">
            <LastGames league={league} log={log.data} />
            <Profile a={a} />
          </div>
        </div>
      )}
      {tab === 'log' && (log.isPending ? <Loading rows={6} /> : log.isError ? <ErrorState error={log.error} retry={log.refetch} /> : <GameLog league={league} log={log.data} />)}
      {tab === 'news' && <News q={overview} />}
    </>
  )
}

/** "Yards Per Rush Attempt" and the like, short enough to sit four across on a phone. */
const SHORT: Record<string, string> = {
  rushingAttempts: 'Carries',
  rushingYards: 'Rushing yards',
  rushingTouchdowns: 'Rushing TDs',
  yardsPerRushAttempt: 'Yards a carry',
  receivingYards: 'Receiving yards',
  receivingTouchdowns: 'Receiving TDs',
  yardsPerReception: 'Yards a catch',
  passingYards: 'Passing yards',
  passingTouchdowns: 'Passing TDs',
  avgPoints: 'Points',
  avgRebounds: 'Rebounds',
  avgAssists: 'Assists',
  fieldGoalPct: 'Field goal %',
}

/** A rank past this says little. */
const RANKED = 50

const seasonStats = (stats: Any[]) =>
  stats
    .slice(0, 4)
    .map((s) => ({ value: s.displayValue, label: [SHORT[s.name] ?? sentence(s.shortDisplayName ?? s.displayName), s.rank && s.rank <= RANKED && s.rankDisplayValue].filter(Boolean).join(', ') }))

/** ESPN sends a birthday as day/month/year. */
function birthday(dob?: string) {
  const [d, m, y] = (dob ?? '').split('/').map(Number)
  return y ? new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : undefined
}

function Profile({ a }: { a: Any }) {
  const facts = [
    ['Height, weight', [a.displayHeight, a.displayWeight].filter(Boolean).join(', ')],
    ['Born', [birthday(a.displayDOB), a.displayBirthPlace].filter(Boolean).join(', ')],
    ['Age', a.age],
    ['College', a.college?.name],
    ['Draft', a.displayDraft?.replace(/^(\d+): Rd (\d+), Pk (\d+).*/, '$1, round $2, pick $3')],
    ['Experience', a.displayExperience && sentence(a.displayExperience)],
  ].filter(([, v]) => v)
  if (!facts.length) return null
  return (
    <Section title="Profile">
      <dl>
        {facts.map(([k, v]) => (
          <Fact key={k} label={k}>
            {v}
          </Fact>
        ))}
      </dl>
    </Section>
  )
}

/** Columns an overview has no room for. The game log has them all. */
const MINOR = new Set(['LNG', 'FUM', 'LST', 'FF', 'KB', 'TGTS', 'PF', 'FT', 'FG', '3PT', 'FR'])

/** The stats worth a column when space is short, as indexes into `labels`. */
function useMainColumns(labels: string[], most: number, phone = 5) {
  const room = useIsDesktop() ? most : phone
  const main = labels.map((_, i) => i).filter((i) => !MINOR.has(labels[i]))
  // Basketball lists points last; keep them whatever is cut.
  const points = labels.indexOf('PTS')
  return points < 0 || main.length <= room ? main.slice(0, room) : [points, ...main.filter((i) => i !== points).slice(0, room - 1)]
}

const pick = (values: string[] | undefined, columns: number[]) => columns.map((i) => values?.[i] ?? '–')

function SeasonSplits({ stats }: { stats: Any }) {
  const labels: string[] = stats.labels ?? []
  const columns = useMainColumns(labels, 7)
  const splits: Any[] = (stats.splits ?? []).filter((s: Any) => s.displayName !== 'Projected')
  if (!splits.length) return null
  return (
    <Section title="Season">
      <StatTable labels={pick(labels, columns)} lead={<LeadHeading />}>
        {splits.map((s) => (
          <tr key={s.displayName} className="border-t border-line">
            <LeadCell>{sentence(s.displayName)}</LeadCell>
            <StatCells values={pick(s.stats, columns)} />
          </tr>
        ))}
      </StatTable>
    </Section>
  )
}

interface LoggedGame {
  id: string
  event: Any
  stats: string[]
}

/** Every season type's games, newest first. */
const loggedSeasons = (log: Any): { name: string; games: LoggedGame[] }[] =>
  (log?.seasonTypes ?? []).map((st: Any) => ({
    name: st.displayName,
    games: (st.categories ?? [])
      .filter((c: Any) => c.type === 'event')
      .flatMap((c: Any) => c.events ?? [])
      .map((r: Any) => ({ id: r.eventId, event: log.events?.[r.eventId] ?? {}, stats: r.stats ?? [] })),
  }))

/** The season's games that count, newest first. */
const seasonGames = (log: Any) =>
  loggedSeasons(log)
    .filter((s) => !/preseason/i.test(s.name))
    .flatMap((s) => s.games)
    .sort((a, b) => String(b.event.gameDate).localeCompare(String(a.event.gameDate)))

const BY_POSITION: Record<string, string> = { QB: 'passingYards', RB: 'rushingYards', FB: 'rushingYards', WR: 'receivingYards', TE: 'receivingYards' }
const BAR_TITLES: Record<string, string> = {
  passingYards: 'Passing yards',
  rushingYards: 'Rushing yards',
  receivingYards: 'Receiving yards',
  points: 'Points',
  totalTackles: 'Tackles',
}

/** The stat a player is known for, game by game. */
function GameBars({ league, log, position }: { league: LeagueId; log: Any; position?: string }) {
  const names: string[] = log?.names ?? []
  const wanted = [BY_POSITION[position ?? ''], 'points', 'totalTackles'].find((n) => n && names.includes(n))
  const at = wanted ? names.indexOf(wanted) : -1
  const games = seasonGames(log).slice(0, 13).reverse()
  if (!wanted || at < 0 || games.length < 2) return null
  return (
    <Section title={`${BAR_TITLES[wanted]} by game`}>
      <BarChart
        bars={games.map((g) => {
          const value = Number(g.stats[at]?.replace(/,/g, '')) || 0
          return { id: g.id, value: Math.max(0, value), label: g.event.opponent?.abbreviation, title: `${value} ${BAR_TITLES[wanted].toLowerCase()}, ${gameName(g.event, league)}`, to: gameHref({ league, id: g.id }) }
        })}
      />
    </Section>
  )
}

/** "Wk 15 at MIN", or "Dec 22 at BOS" where there are no weeks. */
function gameName(e: Any, league: LeagueId) {
  const when = league !== 'nba' && e.week ? `Wk ${e.week}` : e.gameDate && shortDate(ymd(new Date(e.gameDate)))
  return [when, e.atVs === '@' ? 'at' : e.atVs, e.opponent?.abbreviation].filter(Boolean).join(' ')
}

function LastGames({ league, log }: { league: LeagueId; log: Any }) {
  const labels: string[] = log?.labels ?? []
  const columns = useMainColumns(labels, 5, 4)
  const games = seasonGames(log).slice(0, 6)
  if (!games.length) return null
  return (
    <Section title="Last games">
      <LogTable league={league} labels={pick(labels, columns)} games={games.map((g) => ({ ...g, stats: pick(g.stats, columns) }))} />
    </Section>
  )
}

function GameLog({ league, log }: { league: LeagueId; log: Any }) {
  const seasons = loggedSeasons(log).filter((s) => s.games.length)
  if (!seasons.length) return <Empty>No games played yet.</Empty>
  return (
    <div className="space-y-8">
      {seasons.map((s) => (
        <Section key={s.name} title={s.name}>
          <LogTable league={league} labels={log.labels ?? []} games={s.games} />
        </Section>
      ))}
    </div>
  )
}

function LogTable({ league, labels, games }: { league: LeagueId; labels: string[]; games: LoggedGame[] }) {
  return (
    <StatTable
      labels={labels}
      lead={
        <>
          <LeadHeading />
          <th />
        </>
      }
    >
      {games.map(({ id, event: e, stats }) => (
        <tr key={id} className="border-t border-line hover:border-ink">
          <LeadCell>
            <Link to={gameHref({ league, id })}>{gameName(e, league)}</Link>
          </LeadCell>
          <td className={clsx('pl-3 text-right whitespace-nowrap', e.gameResult === 'W' ? 'text-good' : e.gameResult === 'L' && 'text-bad')}>
            {e.gameResult} {e.score?.replace('-', '–').replace(/ \d*OT$/, '')}
          </td>
          <StatCells values={stats} />
        </tr>
      ))}
    </StatTable>
  )
}

function News({ q }: { q: { data?: Any; isPending: boolean; error: unknown; refetch: () => void } }) {
  if (q.isPending) return <Loading rows={4} />
  if (!q.data) return <ErrorState error={q.error} retry={q.refetch} />
  const news: Any[] = q.data.news ?? []
  if (!news.length) return <Empty>No recent stories.</Empty>
  return (
    <div className="border-t-2 border-ink">
      {news.map((n) => (
        <Story key={n.id ?? n.headline} headline={n.headline} published={n.published ?? n.lastModified} url={n.links?.web?.href} />
      ))}
    </div>
  )
}
