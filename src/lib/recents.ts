import type { LeagueId } from './espn'
import { createStore } from './store'

/** A team or player opened from search. */
export interface Recent {
  kind: 'team' | 'player'
  league: LeagueId
  id: string
  name: string
  meta: string
  image?: string
}

const MOST = 6

const store = createStore('scores.recents.v1', (saved) => (Array.isArray(saved) ? (saved as Recent[]) : []))

export const addRecent = ({ kind, league, id, name, meta, image }: Recent) =>
  store.set([{ kind, league, id, name, meta, image }, ...store.get().filter((r) => r.kind !== kind || r.league !== league || r.id !== id)].slice(0, MOST))

export const useRecents = store.use
