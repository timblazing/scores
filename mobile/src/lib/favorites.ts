import type { LeagueId } from './espn'
import type { Favorite } from './scoresFeed'
import { createStore } from './store'

export type { Favorite }

/** Teams the user follows. The app says "Following"; the key keeps its old name so saved teams survive. */
const store = createStore<Favorite[]>('scores.favorites.v1', (saved) => (Array.isArray(saved) ? saved : []))

const has = (favs: Favorite[], league: LeagueId, id: string) => favs.some((f) => f.league === league && f.id === id)

export function toggleFavorite(fav: Favorite) {
  const favs = store.get()
  store.set(has(favs, fav.league, fav.id) ? favs.filter((f) => f.league !== fav.league || f.id !== fav.id) : [...favs, fav])
}

export function useFavorites() {
  const favs = store.use()
  return { favs, isFav: (league: LeagueId, id: string) => has(favs, league, id) }
}
