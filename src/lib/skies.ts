import { useQueries } from '@tanstack/react-query'
import type { Sky } from '../../shared/sky'
import { QUIET, teamsSky } from '../../shared/teamSky'
import { getTeamSchedule } from './espn'
import { useFavorites } from './favorites'

export const QUIET_SKY: Sky = teamsSky([])

/** The teams you follow, side by side: for pages with no game or team in view. */
export function useFollowingSky(): Sky {
  const { favs } = useFavorites()
  const teams = useQueries({
    queries: favs.map((f) => ({ queryKey: ['schedule', f.league, f.id, '2'], queryFn: () => getTeamSchedule(f.league, f.id, '2'), staleTime: 300_000 })),
  })
  return teamsSky(teams.map((t) => t.data?.team.color ?? QUIET))
}
