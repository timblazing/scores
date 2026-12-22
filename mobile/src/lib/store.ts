import Storage from 'expo-sqlite/kv-store'
import { useSyncExternalStore } from 'react'

/** A value shared by every component that reads it. */
export function createValue<T>(initial: T) {
  const listeners = new Set<() => void>()
  let value = initial

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }
  const get = () => value

  return {
    get,
    set(next: T) {
      value = next
      listeners.forEach((listener) => listener())
    },
    use: () => useSyncExternalStore(subscribe, get),
  }
}

/** A shared value that is also saved on the phone. `parse` gets null when nothing readable is saved. */
export function createStore<T>(key: string, parse: (saved: unknown) => T) {
  const value = createValue(parse(readJson(key)))
  return {
    ...value,
    set(next: T) {
      Storage.setItemSync(key, JSON.stringify(next))
      value.set(next)
    },
  }
}

function readJson(key: string): unknown {
  try {
    return JSON.parse(Storage.getItemSync(key) ?? 'null')
  } catch {
    return null
  }
}
