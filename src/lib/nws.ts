// Backup forecast from the US National Weather Service (api.weather.gov):
// free, no key, browser-friendly, US only. Used when Open-Meteo can't be
// reached, so its raw grid is converted into the same Hour shape (imperial).
import type { Forecast, Hour } from './weather'

const HOUR = 3_600_000

type Span<T> = { validTime: string; value: T }
type Series = { values?: Span<number | null>[] }
type WeatherEntry = { weather: string | null; intensity: string | null; coverage: string | null }
export type NwsGrid = Record<string, unknown> & { weather?: { values?: Span<WeatherEntry[]>[] } }

/** "2026-11-27T03:00:00+00:00/PT3H" → [start, end) in epoch ms. */
export function parseInterval(s: string): [number, number] {
  const [startIso, dur = ''] = s.split('/')
  const start = Date.parse(startIso)
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(dur)
  if (!m || Number.isNaN(start)) throw new Error(`Odd time interval: ${s}`)
  const minutes = (Number(m[1] ?? 0) * 24 + Number(m[2] ?? 0)) * 60 + Number(m[3] ?? 0)
  return [start, start + minutes * 60_000]
}

function spansOf<T>(values: Span<T>[] | undefined) {
  const spans = (values ?? []).map((v) => {
    const [from, to] = parseInterval(v.validTime)
    return { from, to, value: v.value }
  })
  return (t: number) => spans.find((s) => t >= s.from && t < s.to)
}

/** A reading that holds for the whole span (temperature, wind, …). */
function level(grid: NwsGrid, key: string, fallback: number) {
  const find = spansOf((grid[key] as Series | undefined)?.values)
  return (t: number) => find(t)?.value ?? fallback
}

/** A total over the span (rain, snow), spread evenly across its hours. */
function amount(grid: NwsGrid, key: string) {
  const find = spansOf((grid[key] as Series | undefined)?.values)
  return (t: number) => {
    const s = find(t)
    return s?.value ? s.value / Math.max(1, (s.to - s.from) / HOUR) : 0
  }
}

const cToF = (c: number) => (c * 9) / 5 + 32
const kmhToMph = (k: number) => k / 1.609344
const mmToIn = (mm: number) => mm / 25.4
const rad = Math.PI / 180

/** Sun height above the horizon in degrees (good to well under a degree). */
export function sunElevation(t: number, lat: number, lon: number): number {
  const d = t / 86_400_000 - 10_957.5 // days since J2000
  const g = (357.529 + 0.98560028 * d) * rad
  const q = 280.459 + 0.98564736 * d
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad
  const e = (23.439 - 0.00000036 * d) * rad
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / rad
  const dec = Math.asin(Math.sin(e) * Math.sin(L))
  const gmst = (18.697374558 + 24.06570982441908 * d) * 15
  const hourAngle = (gmst + lon - ra) * rad
  const sinEl = Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(hourAngle)
  return Math.asin(sinEl) / rad
}

/** NWS doesn't publish hourly UV, so estimate it from sun height and clouds. */
export function estimateUv(elevation: number, cloudCover: number): number {
  if (elevation <= 0) return 0
  const clear = 12 * Math.sin(elevation * rad) ** 2.5
  return Math.round(clear * (1 - 0.6 * (cloudCover / 100)) * 10) / 10
}

/** Turns NWS weather words into the WMO code the rest of the app speaks. */
export function wmoCode(entries: WeatherEntry[] | undefined, cloudCover: number): number {
  const real = (entries ?? []).filter((e) => e.weather && e.coverage !== 'slight_chance')
  const has = (...kinds: string[]) => real.some((e) => kinds.includes(e.weather!))
  const heavy = real.some((e) => e.intensity === 'heavy')
  const light = real.some((e) => e.intensity === 'light' || e.intensity === 'very_light')
  if (has('thunderstorms')) return 95
  if (has('snow', 'blowing_snow', 'sleet')) return heavy ? 75 : light ? 71 : 73
  if (has('snow_showers')) return 85
  if (has('freezing_rain')) return 66
  if (has('freezing_drizzle')) return 56
  if (has('rain')) return heavy ? 65 : light ? 61 : 63
  if (has('rain_showers')) return heavy ? 82 : 80
  if (has('drizzle')) return 53
  if (has('fog', 'freezing_fog')) return 45
  return cloudCover < 20 ? 0 : cloudCover < 50 ? 1 : cloudCover < 85 ? 2 : 3
}

/** Same window as the Open-Meteo request: last hour plus the next 26. */
export function parseNwsGrid(grid: NwsGrid, lat: number, lon: number, now: number): Hour[] {
  const temp = level(grid, 'temperature', NaN)
  const feels = level(grid, 'apparentTemperature', NaN)
  const dew = level(grid, 'dewpoint', NaN)
  const humidity = level(grid, 'relativeHumidity', 50)
  const sky = level(grid, 'skyCover', 50)
  const wind = level(grid, 'windSpeed', 0)
  const gusts = level(grid, 'windGust', NaN)
  const pop = level(grid, 'probabilityOfPrecipitation', 0)
  const rain = amount(grid, 'quantitativePrecipitation')
  const snow = amount(grid, 'snowfallAmount')
  const weather = spansOf(grid.weather?.values)

  const first = now - (now % HOUR) - HOUR
  const hours: Hour[] = []
  for (let i = 0; i < 27; i++) {
    const t = first + i * HOUR
    const c = temp(t)
    if (Number.isNaN(c)) continue // past the end of the forecast
    const cover = sky(t)
    const elevation = sunElevation(t, lat, lon)
    const w = kmhToMph(wind(t))
    const g = gusts(t)
    hours.push({
      time: t,
      temp: cToF(c),
      feelsLike: cToF(Number.isNaN(feels(t)) ? c : feels(t)),
      humidity: humidity(t),
      dewPoint: cToF(Number.isNaN(dew(t)) ? c - 5 : dew(t)),
      rainChance: pop(t),
      precip: mmToIn(rain(t)),
      snowfall: mmToIn(snow(t)),
      code: wmoCode(weather(t)?.value, cover),
      cloudCover: cover,
      wind: w,
      gusts: Number.isNaN(g) ? w : Math.max(w, kmhToMph(g)),
      uv: estimateUv(elevation, cover),
      isDay: elevation > -0.833,
    })
  }
  return hours
}

async function getJson(url: string, signal: AbortSignal) {
  const res = await fetch(url, { signal, headers: { Accept: 'application/geo+json' } })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { detail?: string; title?: string } | null
    throw new Error(`HTTP ${res.status}${body?.detail || body?.title ? `: ${body.detail || body.title}` : ''}`)
  }
  return res.json()
}

export async function fetchNws(lat: number, lon: number, signal: AbortSignal): Promise<Forecast> {
  const point = (await getJson(`https://api.weather.gov/points/${lat.toFixed(4)},${lon.toFixed(4)}`, signal)) as {
    properties?: { forecastGridData?: string }
  }
  const gridUrl = point.properties?.forecastGridData
  if (!gridUrl) throw new Error('no forecast for this spot (US only)')
  const grid = (await getJson(gridUrl, signal)) as { properties: NwsGrid }
  const hours = parseNwsGrid(grid.properties, lat, lon, Date.now())
  if (hours.length < 24) throw new Error('forecast too short')
  return { fetchedAt: Date.now(), lat, lon, hours, source: 'nws' }
}
