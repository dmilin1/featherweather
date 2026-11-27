// Hourly forecast from Open-Meteo (free, no API key). Everything is fetched in
// imperial units and converted for display only, so the advice logic has one
// set of thresholds.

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
  if (!res.ok) throw new Error(`Weather service said ${res.status}`)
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

  return { fetchedAt: Date.now(), lat, lon, hours }
}

const ATTEMPT_TIMEOUT_MS = 10_000
const ATTEMPTS = 3

export class WeatherTimeout extends Error {}

/**
 * fetchForecast, but it never hangs: each attempt gives up after 10s, and a
 * stalled or failed attempt is retried (Open-Meteo occasionally accepts a
 * connection and then never answers; a second try usually goes straight through).
 */
export async function fetchForecastPatiently(lat: number, lon: number, signal: AbortSignal): Promise<Forecast> {
  let lastError: unknown
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    const ctrl = new AbortController()
    const cancel = () => ctrl.abort()
    signal.addEventListener('abort', cancel)
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      ctrl.abort()
    }, ATTEMPT_TIMEOUT_MS)
    try {
      return await fetchForecast(lat, lon, ctrl.signal)
    } catch (e) {
      if (signal.aborted) throw e
      lastError = timedOut ? new WeatherTimeout('The weather service took too long to answer') : e
    } finally {
      clearTimeout(timer)
      signal.removeEventListener('abort', cancel)
    }
    if (attempt < ATTEMPTS) await new Promise((r) => setTimeout(r, 800 * attempt))
  }
  throw lastError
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
