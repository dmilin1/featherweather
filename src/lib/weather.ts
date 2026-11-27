// Hourly forecast from Open-Meteo (free, no API key). Everything is fetched in
// imperial units and converted for display only, so the advice logic has one
// set of thresholds.
import { fetchNws } from './nws'

export interface Hour {
  /** epoch ms at the start of the hour */
  time: number
  temp: number // °F
  feelsLike: number // °F, includes wind chill / heat index
  humidity: number // %
  dewPoint: number // °F
  rainChance: number // %
  precip: number // inches of liquid
  snowfall: number // inches
  code: number // WMO weather code
  cloudCover: number // %
  wind: number // mph
  gusts: number // mph
  uv: number
  isDay: boolean
}

export interface Forecast {
  fetchedAt: number
  lat: number
  lon: number
  hours: Hour[]
  /** missing on forecasts saved before the backup service existed */
  source?: 'open-meteo' | 'nws'
}

const HOURLY = [
  'temperature_2m',
  'apparent_temperature',
  'relative_humidity_2m',
  'dew_point_2m',
  'precipitation_probability',
  'precipitation',
  'snowfall',
  'weather_code',
  'cloud_cover',
  'wind_speed_10m',
  'wind_gusts_10m',
  'uv_index',
  'is_day',
] as const

type HourlyResponse = { time: number[] } & Record<(typeof HOURLY)[number], (number | null)[]>

export async function fetchForecast(lat: number, lon: number, signal?: AbortSignal): Promise<Forecast> {
  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lon.toFixed(4),
    hourly: HOURLY.join(','),
    temperature_unit: 'fahrenheit',
    wind_speed_unit: 'mph',
    precipitation_unit: 'inch',
    timeformat: 'unixtime',
    timezone: 'auto',
    past_hours: '1',
    forecast_hours: '27',
  })
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { signal })
  if (!res.ok) {
    // e.g. 429 "Daily API request limit exceeded" when a shared IP is busy
    const body = (await res.json().catch(() => null)) as { reason?: string } | null
    throw new Error(`HTTP ${res.status}${body?.reason ? `: ${body.reason}` : ''}`)
  }
  const json = (await res.json()) as { hourly: HourlyResponse }
  const h = json.hourly
  const n = (arr: (number | null)[], i: number) => arr[i] ?? 0

  const hours: Hour[] = h.time.map((t, i) => ({
    time: t * 1000,
    temp: n(h.temperature_2m, i),
    feelsLike: n(h.apparent_temperature, i),
    humidity: n(h.relative_humidity_2m, i),
    dewPoint: n(h.dew_point_2m, i),
    rainChance: n(h.precipitation_probability, i),
    precip: n(h.precipitation, i),
    snowfall: n(h.snowfall, i),
    code: n(h.weather_code, i),
    cloudCover: n(h.cloud_cover, i),
    wind: n(h.wind_speed_10m, i),
    gusts: n(h.wind_gusts_10m, i),
    uv: n(h.uv_index, i),
    isDay: n(h.is_day, i) === 1,
  }))

  return { fetchedAt: Date.now(), lat, lon, hours, source: 'open-meteo' }
}

const ATTEMPT_TIMEOUT_MS = 10_000

/** Open-Meteo first (best data); the National Weather Service as a backup. */
const SOURCES = [
  { name: 'Open-Meteo', fetch: fetchForecast },
  { name: 'weather.gov', fetch: fetchNws },
]
const ATTEMPT_ORDER = [0, 1, 0, 1]

/** Every attempt failed. `problems` says why, one line per attempt. */
export class WeatherUnavailable extends Error {
  constructor(
    public problems: string[],
    public allTimedOut: boolean,
  ) {
    super(problems.join(' · '))
  }
}

const aborted = () => new DOMException('Aborted', 'AbortError')

/**
 * Never hangs and doesn't depend on one service: each attempt gives up after
 * 10s, and attempts alternate between Open-Meteo and weather.gov. (Open-Meteo
 * sometimes stalls, and its free tier rate-limits by IP, which bites phones
 * behind shared addresses like iCloud Private Relay or carrier NAT.)
 */
export async function fetchForecastPatiently(lat: number, lon: number, signal: AbortSignal): Promise<Forecast> {
  const problems: string[] = []
  let allTimedOut = true
  for (const [i, which] of ATTEMPT_ORDER.entries()) {
    if (signal.aborted) throw aborted()
    const source = SOURCES[which]
    const ctrl = new AbortController()
    const cancel = () => ctrl.abort()
    signal.addEventListener('abort', cancel)
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      ctrl.abort()
    }, ATTEMPT_TIMEOUT_MS)
    try {
      return await source.fetch(lat, lon, ctrl.signal)
    } catch (e) {
      if (signal.aborted) throw e
      if (!timedOut) allTimedOut = false
      const why = timedOut ? `no answer after ${ATTEMPT_TIMEOUT_MS / 1000}s` : e instanceof Error ? e.message : String(e)
      problems.push(`${source.name}: ${why}`)
      console.warn(`[weather] ${source.name}: ${why}`)
    } finally {
      clearTimeout(timer)
      signal.removeEventListener('abort', cancel)
    }
    if (i < ATTEMPT_ORDER.length - 1) await new Promise((r) => setTimeout(r, 600))
  }
  throw new WeatherUnavailable(problems, allTimedOut)
}

/** The next 24 hourly slots, starting with the hour we're currently in. */
export function next24(forecast: Forecast, now = Date.now()): Hour[] {
  const startOfHour = now - (now % 3_600_000)
  return forecast.hours.filter((h) => h.time >= startOfHour).slice(0, 24)
}

// WMO weather interpretation codes, grouped into what matters for clothing.
export type Sky = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm'

export function skyOf(h: Hour): Sky {
  const c = h.code
  if (c >= 95) return 'storm'
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow'
  if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return 'rain'
  if (c >= 51 && c <= 57) return 'drizzle'
  if (c === 45 || c === 48) return 'fog'
  if (c === 3) return 'cloudy'
  if (c === 1 || c === 2) return 'partly'
  return 'clear'
}
