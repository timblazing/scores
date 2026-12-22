import { useQueries, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Navigate, useParams, useSearchParams } from 'react-router'
import { cardGrid, GameGroup, gameKey } from '@/components/GameRow'
import { DayNav, useWeek, useWeekChoice, WeekNav, type WeekChoice } from '@/components/periods'
import { Empty, ErrorState, PageHeader } from '@/components/ui'
import { getScoreboard, getTeamSchedule, isLeague, LEAGUE_IDS, LEAGUES, type Game, type LeagueId, type Scoreboard } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { addDays, dayLabel, fromYmd, shortDate, todayYmd, ymd } from '@/lib/format'
import { buildScoresFeed, byState, dayRefetchMs, dayStaleMs } from '@/lib/scoresFeed'
import { useSettings } from '@/lib/settings'
import { useIsDesktop } from '@/lib/useMedia'

/** Home (every followed league) at /, or one sport's scores at /:league. */
export function ScoresPage() {
  const { league } = useParams()
  const [params] = useSearchParams()
  if (isLeague(league)) return league === 'nba' ? <DayScores key={league} league={league} /> : <WeekScores key={league} league={league} />

  // Old links kept the sport in the query: /?league=nba.
  const legacy = params.get('league')
  if (isLeague(legacy)) {
    const next = new URLSearchParams(params)
    next.delete('league')
    return <Navigate to={`/${legacy}${next.size ? `?${next}` : ''}`} replace />
  }
  return <Home />
}

/** The day being shown, kept in the URL as `d` unless it's today. */
function useDay() {
  const [params, setParams] = useSearchParams()
  const setDay = (d: string) => setParams(d === todayYmd() ? {} : { d }, { replace: true })
  return [params.get('d') || todayYmd(), setDay] as const
}

function Home() {
  const [day, setDay] = useDay()
  const near = ['Yesterday', 'Today', 'Tomorrow'].includes(dayLabel(day))
  return (
    <>
      <PageHeader title={near ? dayLabel(day) : fromYmd(day).toLocaleDateString(undefined, { weekday: 'long' })}>
        <DayNav value={day} onChange={setDay} />
      </PageHeader>
      {day === todayYmd() ? <HomeFeed /> : <DayGames date={day} leagues={LEAGUE_IDS} />}
    </>
  )
}

const sportNav = 'px-4 pt-5 pb-6 lg:px-0 lg:pt-8 lg:pb-10'

function DayScores({ league }: { league: LeagueId }) {
  const [day, setDay] = useDay()
  return (
    <>
      <div className={sportNav}>
        <DayNav value={day} onChange={setDay} />
      </div>
      <DayGames date={day} leagues={[league]} />
    </>
  )
}

function WeekScores({ league }: { league: LeagueId }) {
  const [choice, setChoice] = useWeekChoice()
  return (
    <>
      <div className={sportNav}>
        <WeekNav league={league} {...choice} onChange={setChoice} />
      </div>
      <WeekGames league={league} {...choice} />
    </>
  )
}

interface Group {
  title: string
  games: Game[]
  live?: boolean
}

const withGames = (groups: Group[]) => groups.filter((g) => g.games.length)

const isRanked = (g: Game) => !!(g.home.rank || g.away.rank)

/** Splits games into followed teams' and everyone else's, keeping their order. */
function useFollowingSplit(games: Game[]) {
  const { isFav } = useFavorites()
  const following = games.filter((g) => isFav(g.league, g.home.id) || isFav(g.league, g.away.id))
  return { following, others: games.filter((g) => !following.includes(g)) }
}

function DayGames({ date, leagues }: { date: string; leagues: LeagueId[] }) {
  const q = useQuery({
    queryKey: ['day', date, leagues],
    queryFn: () => Promise.all(leagues.map((l) => getScoreboard(l, { date }))),
    staleTime: dayStaleMs(date, todayYmd()),
    refetchInterval: (query) => dayRefetchMs(date, todayYmd(), query.state.data?.flatMap((s) => s.games)),
  })
  const several = leagues.length > 1
  const { following, others } = useFollowingSplit((q.data ?? []).flatMap((s) => s.games).sort(byState))
  // With several leagues on screen, college football is limited to Top 25 games.
  const shown = several ? others.filter((g) => g.league !== 'cfb' || isRanked(g)) : others
  const groups = withGames([
    { title: 'Following', games: following },
    { title: 'Live', games: shown.filter((g) => g.state === 'in'), live: true },
    ...leagues.map((l) => ({ title: several ? LEAGUES[l].name : 'Games', games: shown.filter((g) => g.league === l && g.state !== 'in') })),
  ])
  const what = several ? 'games' : `${LEAGUES[leagues[0]].name} games`
  const when = date === todayYmd() ? 'today' : `on ${shortDate(date)}`
  return <Results q={q} groups={groups} empty={`No ${what} ${when}.`} />
}

function WeekGames({ league, ...choice }: WeekChoice & { league: LeagueId }) {
  const q = useWeek(league, choice)
  const { following, others } = useFollowingSplit([...(q.data?.games ?? [])].sort((a, b) => a.date.localeCompare(b.date)))
  // Live games first, then (college) Top 25, then everything else by day.
  const top25: Game[] = []
  const days = new Map<string, Game[]>()
  for (const g of others.filter((g) => g.state !== 'in')) {
    if (league === 'cfb' && isRanked(g)) {
      top25.push(g)
      continue
    }
    const day = new Date(g.date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
    days.set(day, [...(days.get(day) ?? []), g])
  }
  const groups = withGames([
    { title: 'Following', games: following.sort(byState) },
    { title: 'Live', games: others.filter((g) => g.state === 'in'), live: true },
    { title: 'Top 25', games: top25 },
    ...[...days].map(([title, games]) => ({ title, games })),
  ])
  return <Results q={q} groups={groups} empty="No games scheduled this week." />
}

/** Home for today: followed teams first, then each league's current games. */
function HomeFeed() {
  const { leagues } = useSettings()
  const { favs } = useFavorites()
  const today = todayYmd()
  // Yesterday and today load first; the week ahead (for Following's next matchups) follows once they settle.
  const days = Array.from({ length: 9 }, (_, i) => ymd(addDays(new Date(), i - 1)))
  const feedLeagues = [...new Set([...leagues, ...favs.map((f) => f.league)])]
  const dayQuery = (league: LeagueId, date: string, enabled = true) => ({
    queryKey: ['day', league, date],
    queryFn: () => getScoreboard(league, { date }),
    enabled,
    staleTime: dayStaleMs(date, today),
    refetchInterval: (query: { state: { data?: Scoreboard } }) => dayRefetchMs(date, today, query.state.data?.games),
  })
  const near = useQueries({ queries: feedLeagues.flatMap((league) => days.filter((d) => d <= today).map((date) => dayQuery(league, date))) })
  const nearSettled = near.every((r) => !r.isPending)
  const ahead = useQueries({ queries: feedLeagues.flatMap((league) => days.filter((d) => d > today).map((date) => dayQuery(league, date, nearSettled))) })
  const results = [...near, ...ahead]
  const schedules = useQueries({
    queries: favs.flatMap((team) =>
      ['2', '3'].map((seasonType) => ({
        queryKey: ['schedule', team.league, team.id, seasonType],
        queryFn: () => getTeamSchedule(team.league, team.id, seasonType),
        staleTime: 300_000,
      })),
    ),
  })
  const { following, groups, unscheduled } = buildScoresFeed(
    results.flatMap((r) => r.data?.games ?? []),
    schedules.flatMap((r) => r.data?.games ?? []),
    favs,
    leagues,
    today,
  )
  const queries = [...results, ...schedules]
  const failed = queries.filter((r) => r.isError)
  const loaded = queries.some((r) => r.data)
  const pending = !nearSettled || schedules.some((r) => r.isPending)
  const retry = () => failed.forEach((r) => r.refetch())
  // Live games lift out of their sports into their own section, after Following.
  const followingKeys = new Set(following.map(gameKey))
  const live = groups.flatMap((g) => g.games).filter((g) => g.state === 'in' && !followingKeys.has(gameKey(g)))
  const sections = withGames([
    { title: 'Following', games: following },
    { title: 'Live', games: live, live: true },
    ...groups.map((group) => ({ title: LEAGUES[group.league].name, games: group.games.filter((g) => !live.includes(g)) })),
  ])
  return (
    <>
      {failed.length > 0 && !loaded && !pending && (
        <div className="px-3 lg:px-0">
          <ErrorState error={failed[0].error} retry={retry} />
        </div>
      )}
      {pending && !sections.length && <LoadingCards />}
      <Sections groups={sections} />
      {unscheduled.length > 0 && !schedules.some((r) => r.isPending || r.isError) && (
        <p className="px-4 pt-6 text-label text-ink-muted lg:px-0">{unscheduled.map((f) => f.name).join(', ')} · Awaiting the next scheduled game.</p>
      )}
      {!favs.length && !pending && <p className="px-4 pt-6 text-label text-ink-muted lg:px-0">Follow teams in Settings to pin their games to the top.</p>}
      {failed.length > 0 && loaded && (
        <p className="px-4 pt-6 text-label text-ink-soft lg:px-0">
          Some games couldn’t load from ESPN.{' '}
          <button onClick={retry} className="font-medium text-ink hover:underline">
            Try again
          </button>
        </p>
      )}
    </>
  )
}

function Results({ q, groups, empty }: { q: { isPending: boolean; error: unknown; refetch: () => void }; groups: Group[]; empty: string }) {
  if (q.isPending) return <LoadingCards />
  if (groups.length && !q.error) return <Sections groups={groups} />
  return <div className="px-3 lg:px-0">{q.error ? <ErrorState error={q.error} retry={q.refetch} /> : <Empty>{empty}</Empty>}</div>
}

function LoadingCards() {
  return (
    <div className={cardGrid} aria-busy="true" aria-label="Loading">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="h-[123px] animate-pulse rounded-card border border-line bg-panel" />
      ))}
    </div>
  )
}

/** The page's sections, one per row, 48px apart on desktop. */
function Sections({ groups }: { groups: Group[] }) {
  return (
    <div className="space-y-10 lg:space-y-12">
      {groups.map((g) => (
        <Section key={g.title} {...g} />
      ))}
    </div>
  )
}

/** Phones show three games of a long section with "See all"; wider screens show every game. */
function Section({ title, games, live }: Group) {
  const desktop = useIsDesktop()
  const [expanded, setExpanded] = useState(false)
  const collapsible = !desktop && games.length > 4
  return (
    <GameGroup
      title={title}
      live={live}
      games={collapsible && !expanded ? games.slice(0, 3) : games}
      action={
        collapsible && (
          <button className="-my-2 min-h-8" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            {expanded ? 'See less' : `See all ${games.length}`}
          </button>
        )
      }
    />
  )
}
