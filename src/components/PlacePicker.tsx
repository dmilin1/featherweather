import { useEffect, useState } from 'react'
import { LocationError, searchPlaces, type Place, type SearchResult } from '../lib/location'
import { PinIcon } from './Icons'

interface Props {
  onPick: (p: Place) => void
  onLocate: () => Promise<void>
}

/** "Use my location" plus a city search fallback. */
export default function PlacePicker({ onPick, onLocate }: Props) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setResults([])
      return
    }
    const ctrl = new AbortController()
    const id = setTimeout(() => {
      searchPlaces(q, ctrl.signal)
        .then((r) => {
          setResults(r)
          setMessage(r.length ? null : 'No towns by that name. Try another spelling?')
        })
        .catch(() => !ctrl.signal.aborted && setMessage('Search isn’t working right now.'))
    }, 300)
    return () => {
      clearTimeout(id)
      ctrl.abort()
    }
  }, [query])

  async function locate() {
    setBusy(true)
    setMessage(null)
    try {
      await onLocate()
    } catch (e) {
      setMessage(
        e instanceof LocationError && e.denied
          ? 'Location is turned off for this app. You can type your city below instead, or allow location in your phone’s settings.'
          : 'Couldn’t find you just now. Try typing your city instead.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={locate}
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-red px-5 py-3.5 font-display text-xl text-cream shadow-[0_4px_0_var(--color-red-dk)] transition active:translate-y-1 active:shadow-none disabled:opacity-70"
      >
        <PinIcon size={26} className="[&_path]:fill-cream [&_circle]:fill-red" />
        {busy ? 'Looking around…' : 'Use my location'}
      </button>

      <label className="mt-5 block">
        <span className="text-sm font-bold text-ink">or type a city</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="San Jose"
          autoComplete="off"
          enterKeyHint="search"
          className="mt-1 w-full rounded-2xl border-2 border-shade bg-white px-4 py-3 text-lg text-ink placeholder:text-ink-soft/60 focus:border-orange focus:outline-none"
        />
      </label>

      {message && <p className="mt-3 text-[0.95rem] text-red-dk">{message}</p>}

      {results.length > 0 && (
        <ul className="mt-2 overflow-hidden rounded-2xl bg-white">
          {results.map((r) => (
            <li key={r.id} className="border-b border-shade last:border-0">
              <button
                type="button"
                onClick={() => onPick({ lat: r.lat, lon: r.lon, name: r.name, source: 'search', savedAt: Date.now() })}
                className="w-full px-4 py-3 text-left hover:bg-paper"
              >
                <span className="font-bold text-ink">{r.name}</span>
                {r.detail && <span className="text-ink-soft">, {r.detail}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
