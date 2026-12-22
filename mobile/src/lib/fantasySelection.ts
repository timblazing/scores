import Storage from 'expo-sqlite/kv-store'
import { createValue } from './store'

export type FantasyView = 'matchup' | 'league' | 'standings'

// Saved as plain text, not JSON: Sleeper ids are digits too long to survive being read as a number.
const KEY = 'fantasy.league'

const selection = createValue<{ league?: string; view: FantasyView }>({ league: Storage.getItemSync(KEY) ?? undefined, view: 'matchup' })

export function setFantasyLeague(league: string) {
  Storage.setItemSync(KEY, league)
  selection.set({ ...selection.get(), league })
}

export const setFantasyView = (view: FantasyView) => selection.set({ ...selection.get(), view })

/** The Fantasy tab's league id (saved; may no longer be visible) and its view (this session only). */
export const useFantasySelection = selection.use
