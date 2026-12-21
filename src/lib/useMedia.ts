import { useSyncExternalStore } from 'react'

const DESKTOP = '(min-width: 1024px)'

/** True at Tailwind's `lg` width and up, where pages switch to the split view. */
export function useIsDesktop() {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(DESKTOP)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => matchMedia(DESKTOP).matches,
    () => false,
  )
}
