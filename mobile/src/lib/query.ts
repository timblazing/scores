import { focusManager, QueryClient, type Query } from '@tanstack/react-query'
import { useIsFocused } from 'expo-router'
import { AppState, type AppStateStatus } from 'react-native'

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnReconnect: true } },
})

/**
 * `enabled` for a query that polls. Tabs stay mounted, so a hidden screen would keep refreshing: this lets it load once,
 * then wait until the screen is showing again. Not `subscribed`, which drops the data after five minutes hidden.
 */
export function usePollWhileShown() {
  const shown = useIsFocused()
  // Any query's types will do; only whether it has data matters.
  return (query: Pick<Query<any, any, any, any>, 'state'>) => shown || query.state.data === undefined
}

/** Tell TanStack Query when the app is foregrounded so it refetches stale data. */
export function subscribeAppFocus() {
  const sub = AppState.addEventListener('change', (s: AppStateStatus) => focusManager.setFocused(s === 'active'))
  return () => sub.remove()
}
