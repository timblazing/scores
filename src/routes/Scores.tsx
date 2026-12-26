import { useQuery } from '@tanstack/react-query'
import { Navigate, useParams, useSearchParams } from 'react-router'
import { GameLists, withGames, type GameList } from '@/components/GameLists'
import { DayNav, useWeek, useWeekChoice, WeekNav } from '@/components/periods'
import { SportPage } from '@/components/SportPage'
import { Empty, ErrorState, Loading } from '@/components/ui'
import { getScoreboard, isLeague, LEAGUES, type Game, type LeagueId } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { dayDate, fromYmd, shortDate, todayYmd, ymd } from '@/lib/format'
import { byState, dayRefetchMs, dayStaleMs, follows, gameKey } from '@/lib/scoresFeed'
import { useTopGame } from '@/lib/topGame'
import { HomePage } from './Home'

/** Home at /, or one sport's scores at /:league. */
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
  return <HomePage />
}

/** The day being shown, kept in the URL as `d` unless it's today. */
function useDay() {
  const [params, setParams] = useSearchParams()
  const setDay = (d: string) => setParams(d === todayYmd() ? {} : { d }, { replace: true })
  return [params.get('d') || todayYmd(), setDay] as const
}

/** The games to list, all but the one at the top of the page: followed teams' and the rest. */
function useListed(league: LeagueId, games: Game[] | undefined) {
  const { favs } = useFavorites()
  const top = useTopGame(league)
  const others = (games ?? []).filter((g) => g.id !== top?.id)
  const followed = (g: Game) => follows(g, g.home, favs) || follows(g, g.away, favs)
  return { following: others.filter(followed), rest: others.filter((g) => !followed(g)), onlyTop: !!games?.length && !others.length }
}

function DayScores({ league }: { league: LeagueId }) {
  const [day, setDay] = useDay()
  const today = todayYmd()
  const q = useQuery({
    queryKey: ['day', league, day],
    queryFn: () => getScoreboard(league, { date: day }),
    staleTime: dayStaleMs(day, today),
    refetchInterval: (query) => dayRefetchMs(day, today, query.state.data?.games),
  })
  const { following, rest, onlyTop } = useListed(league, q.data?.games.toSorted(byState))
  const lists = withGames([{ title: 'Following', games: following, followed: true }, { title: dayDate(fromYmd(day)), games: rest }])
  return (
    <SportPage league={league} section="scores" control={<DayNav value={day} onChange={setDay} />}>
      <Results q={q} lists={lists} empty={onlyTop ? 'No other games.' : `No ${LEAGUES[league].name} games ${day === today ? 'today' : `on ${shortDate(day)}`}.`} />
    </SportPage>
  )
}

function WeekScores({ league }: { league: LeagueId }) {
  const [choice, setChoice] = useWeekChoice()
  const q = useWeek(league, choice)
  const { following, rest, onlyTop } = useListed(league, q.data?.games)
  const lists = withGames([{ title: 'Following', games: following.sort(byState), dated: true, followed: true }, ...weekLists(rest, league)])
  return (
    <SportPage league={league} section="scores" control={<WeekNav league={league} {...choice} onChange={setChoice} />}>
      <Results q={q} lists={lists} empty={onlyTop ? 'No other games.' : 'No games this week.'} />
    </SportPage>
  )
}

const isRanked = (g: Game) => !!(g.home.rank || g.away.rank)

/** On a day this busy, games from mid-afternoon on are listed apart. */
const BUSY = 6
const LATE_HOUR = 15

/** Live games, then college's Top 25, then the days still to play and the ones already over. */
function weekLists(games: Game[], league: LeagueId): GameList[] {
  const live = games.filter((g) => g.state === 'in')
  const top25 = league === 'cfb' ? games.filter((g) => g.state !== 'in' && isRanked(g)).sort(byState) : []
  const days = new Map<string, Game[]>()
  for (const g of games) {
    if (live.includes(g) || top25.includes(g)) continue
    const day = ymd(new Date(g.date))
    days.set(day, [...(days.get(day) ?? []), g])
  }
  const over = (list: Game[]) => Number(list.every((g) => g.state === 'post'))
  const lists = [...days]
    .sort(([a, x], [b, y]) => over(x) - over(y) || a.localeCompare(b))
    .flatMap(([day, list]): GameList[] => {
      const date = fromYmd(day)
      const late = (g: Game) => new Date(g.date).getHours() >= LATE_HOUR
      if (list.length <= BUSY || list.every(late) || !list.some(late)) return [{ title: dayDate(date), games: list }]
      return [
        { title: dayDate(date), games: list.filter((g) => !late(g)) },
        { title: `${date.toLocaleDateString(undefined, { weekday: 'short' })}, late`, games: list.filter(late) },
      ]
    })
  return withGames([{ title: 'Live', games: live }, { title: 'Top 25', games: top25, dated: true }, ...lists])
}

function Results({ q, lists, empty }: { q: { isPending: boolean; error: unknown; refetch: () => void }; lists: GameList[]; empty: string }) {
  if (q.isPending) return <Loading />
  if (lists.length && !q.error) return <GameLists key={gameKey(lists[0].games[0])} lists={lists} />
  return q.error ? <ErrorState error={q.error} retry={q.refetch} /> : <Empty>{empty}</Empty>
}
