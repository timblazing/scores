import type { LeagueId } from './espn'
import { createStore } from './store'

/** Teams and players opened from search, newest first. */
export type Recent =
  | { kind: 'team'; league: LeagueId; id: string; abbr: string; name: string }
  | { kind: 'player'; league: LeagueId; id: string; name: string; sub: string; headshot?: string }

const MAX = 8

const store = createStore<Recent[]>('scores.recentSearches.v1', (saved) => (Array.isArray(saved) ? saved : []))

const same = (a: Recent, b: Recent) => a.kind === b.kind && a.league === b.league && a.id === b.id

export const addRecent = (recent: Recent) => store.set([recent, ...store.get().filter((r) => !same(r, recent))].slice(0, MAX))

export const clearRecents = () => store.set([])

export const useRecents = store.use
