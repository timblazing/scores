import { useQuery } from '@tanstack/react-query'
import { Link, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { BarChart } from '@/components/BarChart'
import { Page, PagePlaceholder } from '@/components/Page'
import { BarTitle, PageTop } from '@/components/PageTop'
import { QUIET_SKY } from '@/components/Sky'
import { StatTable } from '@/components/StatTable'
import { Story } from '@/components/Story'
import { Empty, ErrorState, Fact, Headshot, injuryTone, Loading, Muted, Rows, Rule, Section, Sections, TabBar, Tabs, Text, usePullRefresh } from '@/components/ui'
import { getAthlete, getAthleteGamelog, getAthleteOverview, headshot, type LeagueId } from '@/lib/espn'
import { sentence } from '@/lib/football'
import { shortDate, ymd } from '@/lib/format'
import { teamsSky } from '@/lib/teamSky'
import { colors, sizes } from '@/theme'

type Any = any

const TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'log', label: 'Game log' },
  { value: 'news', label: 'News' },
] as const
type Tab = (typeof TABS)[number]['value']

export default function PlayerScreen() {
  const { league, id } = useLocalSearchParams<{ league: LeagueId; id: string }>()
  const [tab, setTab] = useState<Tab>('overview')
  const athlete = useQuery({ queryKey: ['athlete', league, id], queryFn: () => getAthlete(league, id), staleTime: 10 * 60_000 })
  const overview = useQuery({ queryKey: ['athlete-ov', league, id], queryFn: () => getAthleteOverview(league, id), staleTime: 5 * 60_000 })
  const log = useQuery({ queryKey: ['gamelog', league, id], queryFn: () => getAthleteGamelog(league, id), staleTime: 5 * 60_000 })
  const refresh = usePullRefresh(() => Promise.all([athlete.refetch(), overview.refetch(), log.refetch()]))

  if (!athlete.data) return <PagePlaceholder query={athlete} refreshControl={refresh} />

  const a = athlete.data
  const injury = a.injuries?.[0]
  const team = a.team && (league === 'cfb' ? a.team.location : a.team.name)
  const role = [a.jersey && `#${a.jersey}`, a.position?.displayName?.toLowerCase()].filter(Boolean).join(', ')

  return (
    <Page sky={a.team?.color ? teamsSky([`#${a.team.color}`]) : QUIET_SKY} bar title={<BarTitle>{a.displayName}</BarTitle>} refreshControl={refresh}>
      <PageTop picture={<PlayerPhoto src={headshot(league, id, 320)} />} name={a.displayName} stats={seasonStats(a.statsSummary?.statistics ?? [])}>
        <Muted size={sizes.tab} style={{ marginTop: 6, textAlign: 'center' }}>
          {a.team ? <Link href={`/team/${league}/${a.team.id}`}>{team}</Link> : null}
          {a.team && role ? ', ' : ''}
          {role}
        </Muted>
        {injury?.status ? (
          <Text strong size={sizes.tab} color={injuryTone(injury.status)} style={{ marginTop: 4 }}>
            {[injury.status, injury.details?.type?.toLowerCase()].filter(Boolean).join(', ')}
          </Text>
        ) : null}
      </PageTop>
      <TabBar>
        <Tabs value={tab} onChange={setTab} options={TABS} />
      </TabBar>
      {tab === 'overview' ? (
        <View style={{ marginTop: 6 }}>
          <Sections>
            <GameBars league={league} log={log.data} position={a.position?.abbreviation} />
            {overview.isPending ? <Loading /> : null}
            {overview.data?.statistics ? <SeasonSplits stats={overview.data.statistics} /> : null}
            <Profile a={a} />
          </Sections>
        </View>
      ) : null}
      {tab === 'log' ? log.isPending ? <Loading /> : log.isError ? <ErrorState error={log.error} retry={log.refetch} /> : <GameLog league={league} log={log.data} /> : null}
      {tab === 'news' ? <News q={overview} /> : null}
    </Page>
  )
}

/** A photo starts a little higher than a logo would, so the head comes near the sky. */
export const PlayerPhoto = ({ src }: { src?: string }) => (
  <View style={{ marginTop: -22, marginBottom: 6 }}>
    <Headshot src={src} width={200} height={146} />
  </View>
)

/** "Yards Per Rush Attempt" and the like, short enough to sit four across. */
const SHORT: Record<string, string> = {
  rushingAttempts: 'Carries',
  rushingYards: 'Rush yds',
  rushingTouchdowns: 'Rush TD',
  yardsPerRushAttempt: 'Average',
  receivingYards: 'Rec yds',
  receivingTouchdowns: 'Rec TD',
  yardsPerReception: 'Average',
  passingYards: 'Pass yds',
  passingTouchdowns: 'Pass TD',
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
    // Yards and scores come before how often they carried it.
    .sort((a, b) => Number(a.name === 'rushingAttempts') - Number(b.name === 'rushingAttempts'))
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
      <Rows>
        {facts.map(([k, v]) => (
          <Fact key={k} label={k}>
            {v}
          </Fact>
        ))}
      </Rows>
    </Section>
  )
}

function SeasonSplits({ stats }: { stats: Any }) {
  const splits: Any[] = (stats.splits ?? []).filter((s: Any) => s.displayName !== 'Projected')
  if (!splits.length) return null
  return (
    <Section title="Season">
      <StatTable headers={stats.labels ?? []} rows={splits.map((s) => ({ key: s.displayName, left: sentence(s.displayName), cells: s.stats ?? [] }))} />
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
  const games = seasonGames(log).slice(0, 13).reverse()
  if (!wanted || games.length < 2) return null
  const at = names.indexOf(wanted)
  return (
    <Section title={`${BAR_TITLES[wanted]} by game`}>
      <BarChart
        height={130}
        bars={games.map((g) => {
          const value = Number(g.stats[at]?.replace(/,/g, '')) || 0
          return { id: g.id, value: Math.max(0, value), label: g.event.opponent?.abbreviation, title: `${value} ${BAR_TITLES[wanted].toLowerCase()}, ${gameName(g.event, league)}`, href: `/game/${league}/${g.id}` }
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

function GameLog({ league, log }: { league: LeagueId; log: Any }) {
  const seasons = loggedSeasons(log).filter((s) => s.games.length)
  if (!seasons.length) return <Empty>No games played yet.</Empty>
  return (
    <Sections>
      {seasons.map((s) => (
        <Section key={s.name} title={s.name}>
          <StatTable
            headers={['', ...(log.labels ?? [])]}
            rows={s.games.map(({ id, event: e, stats }) => ({
              key: id,
              href: `/game/${league}/${id}`,
              left: gameName(e, league),
              cells: [`${e.gameResult ?? ''} ${e.score?.replace('-', '–').replace(/ \d*OT$/, '') ?? ''}`.trim(), ...stats],
              tones: [e.gameResult === 'W' ? colors.good : e.gameResult === 'L' ? colors.bad : undefined],
            }))}
          />
        </Section>
      ))}
    </Sections>
  )
}

function News({ q }: { q: { data?: Any; isPending: boolean; error: unknown; refetch: () => void } }) {
  if (q.isPending) return <Loading />
  if (!q.data) return <ErrorState error={q.error} retry={q.refetch} />
  const news: Any[] = q.data.news ?? []
  if (!news.length) return <Empty>No recent stories.</Empty>
  return (
    <>
      <Rule />
      <Rows>
        {news.map((n) => (
          <Story key={n.id ?? n.headline} headline={n.headline} published={n.published ?? n.lastModified} url={n.links?.web?.href} />
        ))}
      </Rows>
    </>
  )
}
