import { useSyncExternalStore } from 'react'
import { LEAGUE_IDS, type LeagueId } from './espn'
interface Settings {
  leagues: LeagueId[]
}
const KEY = 'scores.settings.v1'
const listeners = new Set<() => void>()
const read = (): Settings => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    const leagues = LEAGUE_IDS.filter((l) => s.leagues?.includes(l))
    return {
      leagues: leagues.length ? leagues : LEAGUE_IDS,
    }
  } catch {
    return { leagues: LEAGUE_IDS }
  }
}
let cache = read()
function set(patch: Partial<Settings>) {
  cache = { ...cache, ...patch }
  localStorage.setItem(KEY, JSON.stringify(cache))
  listeners.forEach((l) => l())
}
export function toggleLeague(l: LeagueId) {
  const next = cache.leagues.includes(l)
    ? cache.leagues.filter((x) => x !== l)
    : [...cache.leagues, l]
  if (next.length) set({ leagues: next })
}
export function useSettings() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => cache,
  )
}
