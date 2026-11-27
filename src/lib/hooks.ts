import { useCallback, useEffect, useRef, useState } from 'react'
import { getPosition, locationAlreadyAllowed, placeName, type Place } from './location'
import { load, save } from './storage'
import { WeatherUnavailable, fetchForecastPatiently, next24, type Forecast } from './weather'

/** Ticks every minute so the hour strip rolls forward on its own. */
export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    const onVisible = () => document.visibilityState === 'visible' && setNow(Date.now())
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [intervalMs])
  return now
}

const STALE_MS = 20 * 60_000
const within = (f: Forecast, p: Place, deg: number) => Math.abs(f.lat - p.lat) < deg && Math.abs(f.lon - p.lon) < deg
/** Same spot: no need to refetch just because of GPS wobble. */
const samePlace = (f: Forecast, p: Place) => within(f, p, 0.01)
/** Close enough (~25 km) that the saved forecast is still worth showing while a fresh one loads. */
const nearby = (f: Forecast, p: Place) => within(f, p, 0.25)

export type ForecastState =
  | { status: 'loading'; forecast: null; error: null }
  | { status: 'ready'; forecast: Forecast; error: string | null; refreshing: boolean }
  | { status: 'error'; forecast: null; error: string; detail: string | null }

/**
 * Shows the last saved forecast instantly (works offline), then refreshes it
 * in the background whenever it's more than 20 minutes old.
 */
export function useForecast(place: Place | null, now: number) {
  const [forecast, setForecast] = useState<Forecast | null>(() => load<Forecast | null>('forecast', null))
  const [error, setError] = useState<string | null>(null)
  /** What exactly went wrong, per attempt, small print for troubleshooting. */
  const [errorDetail, setErrorDetail] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const inflight = useRef<AbortController | null>(null)

  const refresh = useCallback(async () => {
    if (!place) return
    inflight.current?.abort()
    const ctrl = new AbortController()
    inflight.current = ctrl
    setLoading(true)
    try {
      const f = await fetchForecastPatiently(place.lat, place.lon, ctrl.signal)
      if (ctrl.signal.aborted) return // a newer refresh (or place) took over
      setForecast(f)
      save('forecast', f)
      setError(null)
      setErrorDetail(null)
    } catch (e) {
      if (ctrl.signal.aborted) return
      const offline = !navigator.onLine
      setError(
        offline
          ? 'You’re offline.'
          : e instanceof WeatherUnavailable && e.allTimedOut
            ? 'The weather services aren’t answering right now.'
            : 'Couldn’t get the weather right now.',
      )
      setErrorDetail(offline ? null : e instanceof WeatherUnavailable ? [...new Set(e.problems)].join('\n') : String(e))
      console.warn(e)
    } finally {
      if (inflight.current === ctrl) setLoading(false)
    }
  }, [place])

  // Show the saved forecast if it's for roughly here and still covers the coming hours.
  const usable = forecast && place && nearby(forecast, place) && next24(forecast, now).length > 0 ? forecast : null
  const stale = !forecast || !place || !samePlace(forecast, place) || now - forecast.fetchedAt > STALE_MS

  useEffect(() => {
    if (place && stale && !loading && !error) void refresh()
  }, [place, stale, loading, error, refresh])

  // Coming back to the app after a while: try again even if the last attempt failed.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') setError(null)
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onVisible)
    }
  }, [])

  const retry = useCallback(() => {
    setError(null)
    void refresh()
  }, [refresh])

  let state: ForecastState
  if (usable) state = { status: 'ready', forecast: usable, error, refreshing: loading }
  else if (error) state = { status: 'error', forecast: null, error, detail: errorDetail }
  else state = { status: 'loading', forecast: null, error: null }

  return { state, retry }
}

/**
 * Where she is. Remembered between launches; quietly refreshed from GPS on
 * launch when the browser already has permission (so no repeat prompts).
 */
export function usePlace() {
  const [place, setPlaceState] = useState<Place | null>(() => load<Place | null>('place', null))

  const setPlace = useCallback((p: Place | null) => {
    setPlaceState(p)
    save('place', p)
  }, [])

  const locate = useCallback(async () => {
    const { lat, lon } = await getPosition()
    const name = await placeName(lat, lon)
    setPlace({ lat, lon, name, source: 'gps', savedAt: Date.now() })
  }, [setPlace])

  useEffect(() => {
    if (place?.source !== 'gps') return
    let cancelled = false
    void (async () => {
      if (!(await locationAlreadyAllowed())) return
      try {
        const { lat, lon } = await getPosition()
        if (cancelled) return
        const moved = Math.abs(lat - place.lat) > 0.02 || Math.abs(lon - place.lon) > 0.02
        if (moved) setPlace({ lat, lon, name: await placeName(lat, lon), source: 'gps', savedAt: Date.now() })
      } catch {
        // keep the saved place
      }
    })()
    return () => {
      cancelled = true
    }
    // only on launch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { place, setPlace, locate }
}
