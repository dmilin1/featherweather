export type Units = 'imperial' | 'metric'

export const toC = (f: number) => ((f - 32) * 5) / 9

export function temp(f: number, units: Units): string {
  return `${Math.round(units === 'metric' ? toC(f) : f)}°`
}

export function speed(mph: number, units: Units): string {
  return units === 'metric' ? `${Math.round(mph * 1.609)} km/h` : `${Math.round(mph)} mph`
}

export function rainAmount(inches: number, units: Units): string {
  if (units === 'metric') {
    const mm = inches * 25.4
    return mm < 1 ? 'under 1 mm' : `about ${Math.round(mm)} mm`
  }
  if (inches < 0.05) return 'just a sprinkle'
  return `about ${inches < 1 ? inches.toFixed(1).replace(/^0/, '') : inches.toFixed(1)}″`
}

const hourFmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric' })

/** "9 AM" */
export function hourLabel(ms: number): string {
  return hourFmt.format(ms)
}

/** "9a" — compact, for the hour strip */
export function hourShort(ms: number): string {
  return hourFmt.format(ms).replace(' AM', 'a').replace(' PM', 'p')
}

export function isTomorrow(ms: number, now = Date.now()): boolean {
  return new Date(ms).toDateString() !== new Date(now).toDateString()
}

/** "9 AM" or "9 AM tomorrow" */
export function whenLabel(ms: number, now = Date.now()): string {
  return isTomorrow(ms, now) ? `${hourLabel(ms)} tomorrow` : hourLabel(ms)
}
