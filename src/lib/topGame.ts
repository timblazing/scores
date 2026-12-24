import { useQuery } from '@tanstack/react-query'
import { getScoreboard, type LeagueId, type Scoreboard } from './espn'
import { useFavorites } from './favorites'
import { todayYmd } from './format'
import { topGame } from './scoresFeed'

export const boardRefetchMs = (q: { state: { data?: Scoreboard } }) => (q.state.data?.games.some((g) => g.state === 'in') ? 15_000 : 60_000)

/** The sport's current games: this week's in football, this day's in the NBA. ESPN sends the season's list of weeks with them. */
export const useCurrentBoard = (league: LeagueId) =>
  useQuery({ queryKey: ['sb', league, 'current'], queryFn: () => getScoreboard(league), refetchInterval: boardRefetchMs })

/** The sport's game at the top of its pages. */
export function useTopGame(league: LeagueId) {
  const { data, isPending } = useCurrentBoard(league)
  const { favs } = useFavorites()
  return { game: topGame(data?.games ?? [], favs, todayYmd()), isPending }
}
