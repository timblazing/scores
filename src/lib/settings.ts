import { useSyncExternalStore } from 'react'
import { LEAGUE_IDS, type LeagueId } from './espn'
export interface SleeperUser {
  username: string
  userId: string
  displayName?: string
}
interface Settings {
  leagues: LeagueId[]
  sleeper?: SleeperUser
}
const KEY = 'scores.settings.v1'
const listeners = new Set<() => void>()
const read = (): Settings => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    const leagues = LEAGUE_IDS.filter((l) => s.leagues?.includes(l))
    return {
      leagues: leagues.length ? leagues : LEAGUE_IDS,
      sleeper: s.sleeper?.userId ? s.sleeper : undefined,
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
export const setSleeper = (sleeper?: SleeperUser) => set({ sleeper })
export function useSettings() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => cache,
  )
}
