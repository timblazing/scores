import { useQueries } from '@tanstack/react-query'
import { getTeamSchedule } from './espn'
import { useFavorites } from './favorites'
import type { Sky } from './sky'
import { QUIET, teamsSky } from './teamSky'

/** The teams you follow, side by side: for pages with no game or team in view. */
export function useFollowingSky(): Sky {
  const { favs } = useFavorites()
  const teams = useQueries({
    queries: favs.map((f) => ({ queryKey: ['schedule', f.league, f.id, '2'], queryFn: () => getTeamSchedule(f.league, f.id, '2'), staleTime: 5 * 60_000 })),
  })
  return teamsSky(teams.map((t) => t.data?.team.color ?? QUIET))
}
