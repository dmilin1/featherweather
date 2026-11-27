export interface Place {
  lat: number
  lon: number
  name: string
  /** 'gps' places get refreshed automatically; 'search' places stay put */
  source: 'gps' | 'search'
  savedAt: number
}

export class LocationError extends Error {
  constructor(
    message: string,
    public denied = false,
  ) {
    super(message)
  }
}

export function getPosition(): Promise<{ lat: number; lon: number }> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new LocationError('This browser can’t share its location.'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
      (err) =>
        reject(
          err.code === err.PERMISSION_DENIED
            ? new LocationError('Location permission was turned down.', true)
            : new LocationError('Couldn’t find where you are right now.'),
        ),
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 30 * 60_000 },
    )
  })
}

/** True only when the browser will hand over location without a prompt. */
export async function locationAlreadyAllowed(): Promise<boolean> {
  try {
    const status = await navigator.permissions.query({ name: 'geolocation' })
    return status.state === 'granted'
  } catch {
    return false
  }
}

/** Turns coordinates into a friendly neighbourhood/city name. */
export async function placeName(lat: number, lon: number): Promise<string> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      localityLanguage: 'en',
    })
    // A name is nice to have; never let a slow lookup hold up "Use my location".
    const ctrl = new AbortController()
    timer = setTimeout(() => ctrl.abort(), 6_000)
    const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?${params}`, { signal: ctrl.signal })
    if (!res.ok) throw new Error()
    const j = (await res.json()) as { city?: string; locality?: string; principalSubdivision?: string }
    return j.city || j.locality || j.principalSubdivision || 'Right here'
  } catch {
    return 'Right here'
  } finally {
    clearTimeout(timer)
  }
}

export interface SearchResult {
  id: number
  name: string
  detail: string
  lat: number
  lon: number
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
  const params = new URLSearchParams({ name: query, count: '6', language: 'en', format: 'json' })
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`, { signal })
  if (!res.ok) throw new Error('Search isn’t working right now.')
  const j = (await res.json()) as {
    results?: { id: number; name: string; admin1?: string; country?: string; latitude: number; longitude: number }[]
  }
  return (j.results ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    detail: [r.admin1, r.country].filter(Boolean).join(', '),
    lat: r.latitude,
    lon: r.longitude,
  }))
}
