import { useCallback, useState } from 'react'

const PREFIX = 'featherweather:'

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw == null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function save<T>(key: string, value: T) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // private mode or storage full — the app still works, it just forgets
  }
}

/** useState that survives app restarts. */
export function useStored<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => load(key, fallback))
  const set = useCallback(
    (next: T) => {
      setValue(next)
      save(key, next)
    },
    [key],
  )
  return [value, set] as const
}
