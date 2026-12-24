import { useQueries } from '@tanstack/react-query'
import { Duel, DuelLoading } from '@/components/Duel'
import { SportColumns, withGames, type GameList } from '@/components/GameLists'
import { PageTop } from '@/components/PageTop'
import { ErrorState, Loading } from '@/components/ui'
import { getScoreboard, getTeamSchedule, LEAGUE_IDS, LEAGUE_TITLES, type LeagueId, type Scoreboard } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { addDays, todayYmd, ymd } from '@/lib/format'
import { buildScoresFeed, byState, dayRefetchMs, dayStaleMs, topGame } from '@/lib/scoresFeed'
import { useSettings } from '@/lib/settings'
import { QUIET_SKY } from '@/lib/skies'
import { gameSky } from '../../shared/sky'

/** Games to list for a sport with none today. */
const NEXT_GAMES = 6

/** Today: the top game, then a list for each sport with followed teams' games first. */
export function HomePage() {
  const { leagues } = useSettings()
  const { favs } = useFavorites()
  const today = todayYmd()
  // Yesterday and today load first; the week ahead (for the next games) follows once they settle.
  const days = Array.from({ length: 9 }, (_, i) => ymd(addDays(new Date(), i - 1)))
  const feedLeagues = LEAGUE_IDS.filter((l) => leagues.includes(l) || favs.some((f) => f.league === l))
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
  const schedules = useQueries({
    queries: favs.flatMap((team) =>
      ['2', '3'].map((seasonType) => ({
        queryKey: ['schedule', team.league, team.id, seasonType],
        queryFn: () => getTeamSchedule(team.league, team.id, seasonType),
        staleTime: 300_000,
      })),
    ),
  })

  const board = [...near, ...ahead].flatMap((r) => r.data?.games ?? [])
  const { following, groups, unscheduled } = buildScoresFeed(board, schedules.flatMap((r) => r.data?.games ?? []), favs, leagues, today)
  const all = [...following, ...groups.flatMap((g) => g.games)]
  const schedulesSettled = schedules.every((r) => !r.isPending)
  // Until the week ahead loads, a finished game would hold the top spot for a moment.
  const settled = nearSettled && schedulesSettled && (all.some((g) => g.state !== 'post') || ahead.every((r) => !r.isPending))
  const top = settled ? topGame(all, favs, today) : undefined

  const lists: GameList[] = [...groups.map((g) => g.league), ...feedLeagues.filter((l) => !groups.some((g) => g.league === l))].map((league) => {
    const slate = groups.find((g) => g.league === league)?.games ?? []
    const playsToday = slate.some((g) => g.state !== 'pre' || ymd(new Date(g.date)) === today)
    const next = board.filter((g) => g.league === league && g.state === 'pre').sort(byState).slice(0, NEXT_GAMES + 1)
    const games = [...following.filter((g) => g.league === league), ...(playsToday || !leagues.includes(league) ? slate : next)]
    const unique = [...new Map(games.map((g) => [g.id, g])).values()].filter((g) => g.league !== top?.league || g.id !== top.id)
    return { title: LEAGUE_TITLES[league], games: playsToday ? unique : unique.slice(0, NEXT_GAMES), dated: true }
  })

  const queries = [...near, ...ahead, ...schedules]
  const failed = queries.filter((r) => r.isError)
  const retry = () => failed.forEach((r) => r.refetch())
  const note = 'mt-8 text-small text-mute'

  return (
    <>
      <PageTop sky={top ? gameSky(top, favs) : QUIET_SKY} className="mb-7 lg:mb-12">
        <h1 className="sr-only">Today’s games</h1>
        {top ? <Duel game={top} /> : !settled && <DuelLoading />}
      </PageTop>
      {!settled ? (
        <div className="grid gap-column lg:grid-cols-3">
          <Loading />
          <Loading />
          <Loading />
        </div>
      ) : (
        <SportColumns lists={withGames(lists)} />
      )}
      {settled && !top && (failed.length ? <ErrorState error={failed[0].error} retry={retry} /> : <p className="text-mute">No games this week.</p>)}
      {unscheduled.length > 0 && !schedules.some((r) => r.isPending || r.isError) && <p className={note}>No game scheduled yet: {unscheduled.map((f) => f.name).join(', ')}.</p>}
      {!favs.length && settled && top && <p className={note}>Follow a team and its game takes the top spot.</p>}
      {failed.length > 0 && top && (
        <p className={note}>
          Some games couldn’t load from ESPN.{' '}
          <button type="button" onClick={retry} className="font-semibold text-ink hover:underline">
            Try again
          </button>
        </p>
      )}
    </>
  )
}
