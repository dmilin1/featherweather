import { describe, expect, it } from 'vitest'
import { advise, type Plan, type Prefs } from './advice'
import type { Hour } from './weather'

const T0 = new Date('2026-11-26T09:00:00').getTime()
const HOUR = 3_600_000

function day(n: number, over: Partial<Hour> | ((i: number) => Partial<Hour>) = {}): Hour[] {
  return Array.from({ length: n }, (_, i) => ({
    time: T0 + i * HOUR,
    temp: 65,
    feelsLike: 65,
    humidity: 50,
    dewPoint: 45,
    rainChance: 0,
    precip: 0,
    snowfall: 0,
    code: 1,
    cloudCover: 30,
    wind: 5,
    gusts: 8,
    uv: 3,
    isDay: true,
    ...(typeof over === 'function' ? over(i) : over),
  }))
}

const walk: Plan = { where: 'outside', pace: 'moving' }
const sit: Plan = { where: 'outside', pace: 'still' }
const office: Plan = { where: 'inside', pace: 'still' }
const avg: Prefs = { sensitivity: 'average', units: 'imperial' }

describe('advise', () => {
  it('cold windy morning → coat, scarf, gloves', () => {
    const a = advise(day(4, { temp: 40, feelsLike: 33, wind: 18, gusts: 32, uv: 1, cloudCover: 90 }), walk, avg, T0)
    expect(a.headline).toBe('Big-coat weather')
    expect(a.outfit.find((r) => r.label === 'Layer')?.options).toContain('a puffer')
    expect(a.extras.map((e) => e.id)).toEqual(expect.arrayContaining(['scarf', 'gloves']))
    expect(a.vibe).toBe('Freezing and windy')
  })

  it('hot sunny afternoon → sundress, sunscreen, no layer', () => {
    const a = advise(day(5, { temp: 88, feelsLike: 88, uv: 9, cloudCover: 5 }), walk, avg, T0)
    expect(a.mood).toBe('hot')
    expect(a.outfit.some((r) => r.label === 'Layer')).toBe(false)
    expect(a.onePiece).toContain('a light sundress')
    expect(a.extras.map((e) => e.id)).toEqual(expect.arrayContaining(['sunscreen', 'sunhat', 'water']))
  })

  it('rain → rain layer, umbrella, puddle-friendly shoes', () => {
    const a = advise(day(6, (i) => (i >= 2 && i <= 4 ? { rainChance: 80, precip: 0.08, code: 63 } : {})), walk, avg, T0)
    expect(a.headline).toBe('Umbrella weather')
    expect(a.mood).toBe('rainy')
    expect(a.outfit.find((r) => r.label === 'Rain layer')).toBeTruthy()
    expect(a.outfit.find((r) => r.label === 'Shoes')?.options).toContain('rain boots')
    expect(a.story).toMatch(/Rain is likely from about 11 AM to 2 PM/)
  })

  it('rain + strong gusts → hood instead of umbrella', () => {
    const a = advise(day(3, { rainChance: 90, precip: 0.1, code: 63, gusts: 40, wind: 25 }), walk, avg, T0)
    expect(a.headline).toBe('Hood-up weather')
    expect(a.extras.map((e) => e.id)).not.toContain('umbrella')
  })

  it('evening cool-down → bring a layer with timing', () => {
    const a = advise(day(10, (i) => ({ temp: 76 - i * 2.5, feelsLike: 76 - i * 2.5, isDay: i < 7, uv: i < 7 ? 4 : 0 })), walk, avg, T0)
    const layer = a.outfit.find((r) => r.label === 'Bring a layer')
    expect(layer).toBeTruthy()
    expect(layer?.hint).toMatch(/around 6 PM/)
    expect(a.notes.map((n) => n.icon)).toContain('swing')
  })

  it('sitting still makes it feel colder than walking', () => {
    const hours = day(3, { temp: 60, feelsLike: 60, uv: 0, cloudCover: 100 })
    expect(advise(hours, walk, avg, T0).headline).toBe('Light-layer weather')
    expect(advise(hours, sit, avg, T0).headline).toBe('Sweater weather')
  })

  it('runs-cold setting shifts toward warmer clothes', () => {
    const hours = day(3, { temp: 66, feelsLike: 66, uv: 0, cloudCover: 100 })
    const normal = advise(hours, walk, avg, T0)
    const chilly = advise(hours, walk, { ...avg, sensitivity: 'cold' }, T0)
    expect(normal.headline).toBe('T-shirt weather')
    expect(chilly.headline).toBe('Light-layer weather')
  })

  it('indoors on a cold day → comfy inside clothes + coat for the trip', () => {
    const a = advise(day(8, { temp: 38, feelsLike: 33, uv: 1, cloudCover: 80 }), office, avg, T0)
    const trip = a.outfit.find((r) => r.label === 'For getting there')
    expect(trip?.options).toContain('a puffer')
    expect(a.outfit.find((r) => r.label === 'Top')?.options).toContain('a blouse')
  })

  it('indoors on a hot day → summer clothes + AC cardigan', () => {
    const a = advise(day(8, { temp: 95, feelsLike: 97, uv: 9, cloudCover: 0 }), office, avg, T0)
    expect(a.extras.map((e) => e.id)).toContain('cardigan')
    expect(a.notes.map((n) => n.title)).toContain('AC chill')
  })

  it('metric units in the story', () => {
    const a = advise(day(2, { temp: 50, feelsLike: 50 }), walk, { ...avg, units: 'metric' }, T0)
    expect(a.story).toMatch(/10°/)
    expect(a.feelsRange).toBe('feels like 10°')
  })

  it('night → no sunglasses', () => {
    const a = advise(day(3, { temp: 80, feelsLike: 80, isDay: false, uv: 0, cloudCover: 0 }), walk, avg, T0)
    expect(a.extras.map((e) => e.id)).not.toContain('sunglasses')
  })
})
