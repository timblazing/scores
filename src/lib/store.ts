import { useSyncExternalStore } from 'react'

/** A value kept in localStorage and shared by every component that reads it. */
export function createStore<T>(key: string, parse: (saved: unknown) => T) {
  const listeners = new Set<() => void>()
  let value = parse(readJson(key))

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }
  const get = () => value

  return {
    get,
    set(next: T) {
      value = next
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        // Storage is blocked or full: the value lasts until the page closes.
      }
      listeners.forEach((listener) => listener())
    },
    use: () => useSyncExternalStore(subscribe, get),
  }
}

function readJson(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}
