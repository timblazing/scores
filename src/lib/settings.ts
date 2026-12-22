import { LEAGUE_IDS, type LeagueId } from './espn'
import { createStore } from './store'

interface Settings {
  /** Leagues shown on Home, in LEAGUE_IDS order. Never empty. */
  leagues: LeagueId[]
}

const store = createStore('scores.settings.v1', (saved): Settings => {
  const picked = (saved as Partial<Settings> | null)?.leagues
  const leagues = LEAGUE_IDS.filter((l) => picked?.includes(l))
  return { leagues: leagues.length ? leagues : LEAGUE_IDS }
})

export function toggleLeague(league: LeagueId) {
  const { leagues } = store.get()
  const next = LEAGUE_IDS.filter((l) => (l === league ? !leagues.includes(l) : leagues.includes(l)))
  if (next.length) store.set({ leagues: next })
}

export const useSettings = store.use
