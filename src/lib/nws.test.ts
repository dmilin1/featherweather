import { afterEach, describe, expect, it, vi } from 'vitest'
import { estimateUv, parseInterval, parseNwsGrid, sunElevation, wmoCode, type NwsGrid } from './nws'
import { WeatherUnavailable, fetchForecastPatiently } from './weather'

const SJ = { lat: 37.3382, lon: -121.8863 }
const H = 3_600_000
const iso = (t: number) => new Date(t).toISOString().replace('.000Z', '+00:00')

describe('NWS parsing', () => {
  it('reads ISO intervals', () => {
    const [a, b] = parseInterval('2026-11-27T03:00:00+00:00/P2DT9H')
    expect(a).toBe(Date.UTC(2026, 10, 27, 3))
    expect(b - a).toBe((2 * 24 + 9) * H)
    expect(parseInterval('2026-11-27T03:00:00+00:00/PT30M')[1] - a).toBe(30 * 60_000)
  })

  it('knows day from night in San Jose', () => {
    expect(sunElevation(Date.UTC(2026, 10, 27, 20), SJ.lat, SJ.lon)).toBeGreaterThan(25) // noon PST
    expect(sunElevation(Date.UTC(2026, 10, 27, 8), SJ.lat, SJ.lon)).toBeLessThan(-30) // midnight PST
    expect(estimateUv(-5, 0)).toBe(0)
    expect(estimateUv(75, 0)).toBeGreaterThan(9) // summer noon
  })

  it('maps weather words to WMO codes', () => {
    const w = (weather: string, intensity: string | null = null, coverage = 'likely') => [{ weather, intensity, coverage }]
    expect(wmoCode(w('thunderstorms'), 90)).toBe(95)
    expect(wmoCode(w('rain', 'light'), 90)).toBe(61)
    expect(wmoCode(w('snow'), 90)).toBe(73)
    expect(wmoCode(w('fog'), 90)).toBe(45)
    expect(wmoCode(w('rain', 'light', 'slight_chance'), 10)).toBe(0) // too unlikely to draw rain
    expect(wmoCode([{ weather: null, intensity: null, coverage: null }], 95)).toBe(3)
  })

  it('converts a grid into hourly imperial readings', () => {
    const now = Date.UTC(2026, 10, 27, 20, 15)
    const start = Date.UTC(2026, 10, 27, 12)
    const grid: NwsGrid = {
      temperature: { values: [{ validTime: `${iso(start)}/P2D`, value: 10 }] },
      apparentTemperature: { values: [{ validTime: `${iso(start)}/P2D`, value: 8 }] },
      dewpoint: { values: [{ validTime: `${iso(start)}/P2D`, value: 5 }] },
      relativeHumidity: { values: [{ validTime: `${iso(start)}/P2D`, value: 70 }] },
      skyCover: { values: [{ validTime: `${iso(start)}/P2D`, value: 100 }] },
      windSpeed: { values: [{ validTime: `${iso(start)}/P2D`, value: 16.09344 }] },
      windGust: { values: [{ validTime: `${iso(start)}/P2D`, value: 32.18688 }] },
      probabilityOfPrecipitation: { values: [{ validTime: `${iso(start)}/P2D`, value: 80 }] },
      quantitativePrecipitation: { values: [{ validTime: `${iso(start)}/PT6H`, value: 0 }, { validTime: `${iso(start + 6 * H)}/PT6H`, value: 25.4 * 6 * 0.1 }] },
      weather: { values: [{ validTime: `${iso(start)}/P2D`, value: [{ weather: 'rain', intensity: 'moderate', coverage: 'likely' }] }] },
    }
    const hours = parseNwsGrid(grid, SJ.lat, SJ.lon, now)
    expect(hours).toHaveLength(27)
    expect(hours[0].time).toBe(Date.UTC(2026, 10, 27, 19))
    const h = hours[1]
    expect(h.temp).toBeCloseTo(50)
    expect(h.feelsLike).toBeCloseTo(46.4)
    expect(h.dewPoint).toBeCloseTo(41)
    expect(h.wind).toBeCloseTo(10)
    expect(h.gusts).toBeCloseTo(20)
    expect(h.precip).toBeCloseTo(0.1) // 0.6" over 6 hours
    expect(h.rainChance).toBe(80)
    expect(h.code).toBe(63)
    expect(h.isDay).toBe(true)
    expect(hours.some((x) => !x.isDay)).toBe(true)
  })

  it('stops where the forecast runs out', () => {
    const now = Date.UTC(2026, 10, 27, 20)
    const grid: NwsGrid = { temperature: { values: [{ validTime: `${iso(now - H)}/PT10H`, value: 10 }] } }
    expect(parseNwsGrid(grid, SJ.lat, SJ.lon, now)).toHaveLength(10)
  })
})

describe('fetchForecastPatiently', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  const json = (body: unknown, status = 200) =>
    Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }))

  function nwsGrid() {
    const start = Date.now() - (Date.now() % H) - 2 * H
    return { properties: { temperature: { values: [{ validTime: `${iso(start)}/P3D`, value: 12 }] } } }
  }

  it('falls back to weather.gov when Open-Meteo refuses', async () => {
    const fetchMock = vi.fn((url: string) => {
      if (url.includes('open-meteo')) return json({ error: true, reason: 'Daily API request limit exceeded' }, 429)
      if (url.includes('/points/')) return json({ properties: { forecastGridData: 'https://api.weather.gov/gridpoints/MTR/99,82' } })
      return json(nwsGrid())
    })
    vi.stubGlobal('fetch', fetchMock)
    const f = await fetchForecastPatiently(SJ.lat, SJ.lon, new AbortController().signal)
    expect(f.source).toBe('nws')
    expect(f.hours.length).toBeGreaterThanOrEqual(24)
    expect(f.hours[0].temp).toBeCloseTo(53.6)
  })

  it('explains every failed attempt', async () => {
    vi.stubGlobal('fetch', vi.fn((url: string) => (url.includes('open-meteo') ? json({ reason: 'Too many' }, 429) : Promise.reject(new TypeError('Load failed')))))
    const err = await fetchForecastPatiently(SJ.lat, SJ.lon, new AbortController().signal).catch((e) => e)
    expect(err).toBeInstanceOf(WeatherUnavailable)
    expect(err.allTimedOut).toBe(false)
    expect(err.problems).toEqual(['Open-Meteo: HTTP 429: Too many', 'weather.gov: Load failed', 'Open-Meteo: HTTP 429: Too many', 'weather.gov: Load failed'])
  })

  it('stops as soon as it is cancelled', async () => {
    const ctrl = new AbortController()
    const fetchMock = vi.fn(() => {
      ctrl.abort()
      return Promise.reject(new DOMException('Aborted', 'AbortError'))
    })
    vi.stubGlobal('fetch', fetchMock)
    await expect(fetchForecastPatiently(SJ.lat, SJ.lon, ctrl.signal)).rejects.toThrow()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
