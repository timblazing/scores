import { useQueries } from '@tanstack/react-query'
import clsx from 'clsx'
import { Duel } from '@/components/Duel'
import { SportColumns, WideList, withGames, type GameList } from '@/components/GameLists'
import { PageTop } from '@/components/PageTop'
import { ErrorState, Loading } from '@/components/ui'
import { getScoreboard, getTeamSchedule, LEAGUE_IDS, LEAGUE_TITLES, type LeagueId, type Scoreboard } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { addDays, todayYmd, ymd } from '@/lib/format'
import { buildScoresFeed, byState, dayRefetchMs, dayStaleMs, gameKey, stickyTopGame } from '@/lib/scoresFeed'
import { useSettings } from '@/lib/settings'
import { gameSky } from '../../shared/sky'

/** Games to list for a sport with none today. */
const NEXT_GAMES = 6

/** Today: a followed team's live game, the other teams you follow, then a list for each sport. */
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
  const { following, groups } = buildScoresFeed(board, schedules.flatMap((r) => r.data?.games ?? []), favs, leagues, today)
  // Following and the scoreboard need the teams' schedules and today's games; the rest of the week fills in later.
  const loaded = nearSettled && schedules.every((r) => !r.isPending)
  const top = loaded ? stickyTopGame('home', following, favs) : undefined
  const mine = following.filter((g) => g !== top)
  const listed = new Set(following.map(gameKey))

  const lists: GameList[] = [...groups.map((g) => g.league), ...leagues.filter((l) => !groups.some((g) => g.league === l))].map((league) => {
    const slate = groups.find((g) => g.league === league)?.games ?? []
    const playsToday = slate.some((g) => g.state !== 'pre' || ymd(new Date(g.date)) === today)
    const next = board.filter((g) => g.league === league && g.state === 'pre' && !listed.has(gameKey(g))).sort(byState).slice(0, NEXT_GAMES)
    return { title: LEAGUE_TITLES[league], games: playsToday ? slate : next, dated: true }
  })
  const empty = !following.length && !withGames(lists).length
  const settled = loaded && (!empty || ahead.every((r) => !r.isPending))

  const queries = [...near, ...ahead, ...schedules]
  const failed = queries.filter((r) => r.isError)
  const retry = () => failed.forEach((r) => r.refetch())
  const note = 'mt-8 text-small text-mute'

  return (
    <>
      <PageTop sky={top && gameSky(top, favs)} className={clsx(top && 'mb-7 lg:mb-10')}>
        <h1 className="sr-only">Today’s games</h1>
        {top && <Duel game={top} />}
      </PageTop>
      {!settled ? (
        <div className="grid gap-column lg:grid-cols-3">
          <Loading />
          <Loading />
          <Loading />
        </div>
      ) : (
        <div className="space-y-8 lg:space-y-10">
          {mine.length > 0 && <WideList title="Following" games={mine} dated followed />}
          <SportColumns lists={withGames(lists)} />
        </div>
      )}
      {settled && empty && (failed.length ? <ErrorState error={failed[0].error} retry={retry} /> : <p className="text-mute">No games this week.</p>)}
      {!favs.length && settled && !empty && <p className={note}>Follow a team to keep its games at the top.</p>}
      {failed.length > 0 && !empty && (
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
