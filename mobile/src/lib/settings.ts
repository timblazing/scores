import { LEAGUE_IDS, type LeagueId } from './espn'
import { createStore } from './store'

export interface SleeperUser {
  username: string
  userId: string
  displayName?: string
}

export interface Settings {
  /** Followed leagues, in LEAGUE_IDS order. */
  leagues: LeagueId[]
  sleeper?: SleeperUser
  /** Sleeper league ids hidden from the Fantasy tab. */
  hiddenFantasy: string[]
  onboarded: boolean
}

const store = createStore<Settings>('scores.settings.v1', (saved) => {
  const s = (saved ?? {}) as Partial<Settings>
  const leagues = LEAGUE_IDS.filter((l) => s.leagues?.includes(l))
  return {
    leagues: leagues.length ? leagues : LEAGUE_IDS,
    sleeper: s.sleeper?.userId ? s.sleeper : undefined,
    hiddenFantasy: Array.isArray(s.hiddenFantasy) ? s.hiddenFantasy : [],
    onboarded: s.onboarded === true,
  }
})

const update = (patch: Partial<Settings>) => store.set({ ...store.get(), ...patch })

const toggled = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])

/** Ignores an empty selection: at least one league stays followed. */
export function setLeagues(leagues: LeagueId[]) {
  const next = LEAGUE_IDS.filter((l) => leagues.includes(l))
  if (next.length) update({ leagues: next })
}

export const toggleLeague = (league: LeagueId) => setLeagues(toggled(store.get().leagues, league))

export const setSleeper = (sleeper: SleeperUser | undefined) => update({ sleeper })

export const toggleFantasyLeague = (id: string) => update({ hiddenFantasy: toggled(store.get().hiddenFantasy, id) })

export const setOnboarded = (onboarded: boolean) => update({ onboarded })

export const useSettings = store.use
