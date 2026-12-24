import { useSyncExternalStore } from 'react'

function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => matchMedia(query).matches,
    () => false,
  )
}

/** True at Tailwind's `lg` width and up, where pages use the desktop layout. */
export const useIsDesktop = () => useMedia('(min-width: 1024px)')

export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)')
