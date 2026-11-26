// The brains: turns a slice of hourly forecast + her plans into plain-English
// advice and an outfit. Fully deterministic — same inputs, same answer.
import { hourLabel, rainAmount, speed, temp, whenLabel, type Units } from './units'
import {
  BANDS,
  EXTRAS,
  RAIN_LAYER_COLD,
  RAIN_LAYER_WARM,
  RAIN_SHOES,
  SNOW_SHOES,
  bandFor,
  bandSteps,
  type Band,
  type ExtraId,
  type ItemIcon,
  type Mood,
} from './wardrobe'
import { skyOf, type Hour } from './weather'

export type Where = 'outside' | 'inside'
export type Pace = 'still' | 'moving'
export type Sensitivity = 'cold' | 'average' | 'warm'

export interface Plan {
  where: Where
  pace: Pace
}

export interface Prefs {
  sensitivity: Sensitivity
  units: Units
}

export interface OutfitRow {
  label: string
  icon: ItemIcon
  options: string[]
  hint?: string
}

export type NoteIcon =
  | 'rain'
  | 'wind'
  | 'sun'
  | 'humid'
  | 'dry'
  | 'swing'
  | 'moon'
  | 'still'
  | 'moving'
  | 'indoor'
  | 'fog'
  | 'storm'
  | 'snow'
  | 'heat'

export interface Note {
  icon: NoteIcon
  title: string
  text: string
}

export interface Advice {
  headline: string
  mood: Mood
  /** "Chilly and breezy" */
  vibe: string
  /** "feels like 48° to 55°" */
  feelsRange: string
  story: string
  outfit: OutfitRow[]
  /** dresses/jumpsuits that replace top + bottom */
  onePiece: string[]
  extras: { id: ExtraId; label: string; icon: ItemIcon }[]
  notes: Note[]
}

// ---------------------------------------------------------------- tuning --

/** How much warmer/colder things feel to her than to the average person. */
const SENSITIVITY: Record<Sensitivity, number> = { cold: -5, average: 0, warm: 5 }
/** Walking around generates heat; sitting still outdoors you lose it. */
const PACE_OUTSIDE: Record<Pace, number> = { moving: 6, still: -3 }
const PACE_INSIDE: Record<Pace, number> = { moving: 5, still: -1 }
/** Typical heated / air-conditioned indoor temperature. */
const INDOOR_F = 70

const HOUR = 3_600_000

// ------------------------------------------------------------ the maths --

/** Direct sun makes it feel up to ~5°F warmer; clouds and night cancel it. */
function sunBoost(h: Hour): number {
  if (!h.isDay) return 0
  return (Math.min(h.uv, 8) / 8) * 5 * (1 - h.cloudCover / 100)
}

export function feltOutside(h: Hour, pace: Pace, sensitivity: Sensitivity): number {
  return h.feelsLike + sunBoost(h) + PACE_OUTSIDE[pace] + SENSITIVITY[sensitivity]
}

export function feltInside(pace: Pace, sensitivity: Sensitivity): number {
  return INDOOR_F + PACE_INSIDE[pace] + SENSITIVITY[sensitivity]
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const mean = (xs: number[]) => sum(xs) / xs.length
const argMax = (xs: number[]) => xs.indexOf(Math.max(...xs))
const argMin = (xs: number[]) => xs.indexOf(Math.min(...xs))
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function isWet(h: Hour): boolean {
  const sky = skyOf(h)
  return (
    h.precip >= 0.04 ||
    (h.rainChance >= 50 && h.precip >= 0.01) ||
    ((sky === 'rain' || sky === 'storm' || sky === 'drizzle') && h.rainChance >= 40)
  )
}

/** Everything the advice needs to know about the weather, computed once. */
export function readConditions(hours: Hour[]) {
  const wet = hours.map(isWet)
  const rainChances = hours.map((h) => h.rainChance)
  const maxRainChance = Math.max(...rainChances)
  const totalPrecip = sum(hours.map((h) => h.precip))
  const totalSnow = sum(hours.map((h) => h.snowfall))
  const maxGust = Math.max(...hours.map((h) => h.gusts))
  const maxWind = Math.max(...hours.map((h) => h.wind))
  const daylight = hours.filter((h) => h.isDay)
  const sunnyDaylight = daylight.filter((h) => h.cloudCover < 70)
  const sunsetIndex = hours.findIndex((h, i) => i > 0 && hours[i - 1].isDay && !h.isDay)

  return {
    wet,
    rainLikely: wet.some(Boolean),
    rainMaybe: !wet.some(Boolean) && maxRainChance >= 25,
    maxRainChance,
    maxRainAt: hours[argMax(rainChances)].time,
    totalPrecip,
    snowy:
      totalSnow >= 0.05 || hours.some((h) => skyOf(h) === 'snow' && (h.rainChance >= 40 || h.snowfall > 0)),
    stormy: hours.some((h) => skyOf(h) === 'storm' && h.rainChance >= 30),
    foggy: hours.filter((h) => skyOf(h) === 'fog').length >= Math.max(1, hours.length / 3),
    maxGust,
    windy: maxGust >= 30 || maxWind >= 20,
    breezy: maxGust >= 20 || maxWind >= 12,
    maxUV: daylight.length ? Math.max(...daylight.map((h) => h.uv)) : 0,
    sunny: sunnyDaylight.length > 0 && sunnyDaylight.length >= daylight.length / 2,
    meanHumidity: mean(hours.map((h) => h.humidity)),
    meanDewPoint: mean(hours.map((h) => h.dewPoint)),
    sunsetAt: sunsetIndex > 0 ? hours[sunsetIndex].time : null,
    allDark: daylight.length === 0,
  }
}

type Conditions = ReturnType<typeof readConditions>

// ------------------------------------------------------------- the story --

/** A couple of friendly sentences describing what the weather will do. */
export function tellStory(hours: Hour[], c: Conditions, units: Units, now = Date.now()): string {
  const t = (f: number) => temp(f, units)
  const first = hours[0]
  const last = hours[hours.length - 1]
  const startsNow = first.time <= now
  const sentences: string[] = []

  // 1. The temperature arc.
  const temps = hours.map((h) => h.temp)
  const opening = startsNow ? `It’s ${t(first.temp)} right now` : `It’ll be ${t(first.temp)} at ${whenLabel(first.time, now)}`
  if (hours.length === 1) {
    sentences.push(`${opening}.`)
  } else if (Math.max(...temps) - Math.min(...temps) <= 3) {
    sentences.push(`${opening}, and it stays about the same the whole time.`)
  } else {
    const hi = argMax(temps)
    const lo = argMin(temps)
    const ends = [first.temp, last.temp]
    const peak = hi > 0 && hi < hours.length - 1 && temps[hi] - Math.max(...ends) >= 3
    const dip = lo > 0 && lo < hours.length - 1 && Math.min(...ends) - temps[lo] >= 3
    const parts = [opening]
    let from = first.temp
    if (peak) {
      parts.push(`warming up to ${t(temps[hi])} around ${hourLabel(hours[hi].time)}`)
      from = temps[hi]
    } else if (dip) {
      parts.push(`dipping to ${t(temps[lo])} around ${hourLabel(hours[lo].time)}`)
      from = temps[lo]
    }
    const delta = last.temp - from
    const end =
      Math.abs(delta) < 2
        ? `staying near ${t(last.temp)} through ${hourLabel(last.time)}`
        : `${delta < 0 ? 'cooling off' : 'warming up'} to ${t(last.temp)} by ${hourLabel(last.time)}`
    sentences.push(parts.length === 2 ? `${parts[0]}, ${parts[1]}, then ${end}.` : `${parts[0]}, ${end}.`)
  }

  // 2. Feels-like, when it's noticeably different from the thermometer.
  const feelsGap = mean(hours.map((h) => h.feelsLike - h.temp))
  const meanFeels = mean(hours.map((h) => h.feelsLike))
  if (feelsGap <= -4) {
    sentences.push(`${c.breezy ? 'With the wind, it’ll' : 'It’ll'} feel more like ${t(meanFeels)}.`)
  } else if (feelsGap >= 4) {
    sentences.push(`The humidity makes it feel more like ${t(meanFeels)}.`)
  }

  // 3. Sky.
  if (!c.rainLikely && !c.snowy) {
    if (c.foggy) sentences.push('Expect fog.')
    else if (c.allDark) sentences.push(c.sunny ? 'Clear skies.' : 'It’ll be dark out.')
    else if (c.sunny) sentences.push(hours.every((h) => h.cloudCover < 30 || !h.isDay) ? 'Lots of sunshine.' : 'A mix of sun and clouds.')
    else sentences.push('Mostly gray and cloudy.')
  }
  if (c.sunsetAt) sentences.push(`The sun sets around ${hourLabel(c.sunsetAt)}.`)

  // 4. Rain / snow.
  if (c.stormy) {
    sentences.push('Thunderstorms are possible.')
  }
  if (c.snowy) {
    sentences.push('Snow is in the forecast.')
  } else if (c.rainLikely) {
    const wetHours = hours.filter((_, i) => c.wet[i])
    const a = wetHours[0].time
    const b = wetHours[wetHours.length - 1].time
    const when =
      wetHours.length >= hours.length - 1 && hours.length > 2
        ? 'most of the time'
        : a === b
          ? `around ${hourLabel(a)}`
          : `from about ${hourLabel(a)} to ${hourLabel(b + HOUR)}`
    sentences.push(`Rain is likely ${when} (${rainAmount(c.totalPrecip, units)} in all).`)
  } else if (c.rainMaybe) {
    sentences.push(`There’s a small chance of a shower (up to ${Math.round(c.maxRainChance)}%) around ${hourLabel(c.maxRainAt)}.`)
  } else {
    sentences.push('It should stay dry.')
  }

  // 5. Wind.
  if (c.windy) sentences.push(`It’s windy, with gusts up to ${speed(c.maxGust, units)}.`)
  else if (c.breezy) sentences.push(`A little breezy, with gusts around ${speed(c.maxGust, units)}.`)

  return sentences.join(' ')
}

// ------------------------------------------------------------ the advice --

export function advise(hours: Hour[], plan: Plan, prefs: Prefs, now = Date.now()): Advice {
  if (hours.length === 0) throw new Error('No hours to advise on')
  const { units, sensitivity } = prefs
  const t = (f: number) => temp(f, units)
  const c = readConditions(hours)
  const inside = plan.where === 'inside'

  // How warm it feels to her, hour by hour, outdoors. Indoors she still has to
  // get there and back, so we look at the outdoor walk at each end.
  const outdoorFelt = hours.map((h) => feltOutside(h, inside ? 'moving' : plan.pace, sensitivity))
  const loIdx = argMin(outdoorFelt)
  const hiIdx = argMax(outdoorFelt)
  const outLo = outdoorFelt[loIdx]
  const outHi = outdoorFelt[hiIdx]

  let base: Band // what to wear as the core outfit
  let coldest: Band // decides layers and shoes
  let headlineBand: Band
  if (inside) {
    const indoor = feltInside(plan.pace, sensitivity)
    const trip = [outdoorFelt[0], outdoorFelt[outdoorFelt.length - 1]]
    // On a hot day you still dress for the heat even if you'll be in the AC.
    base = bandFor(Math.max(...trip) > indoor ? (Math.max(...trip) + indoor) / 2 : indoor)
    coldest = bandFor(Math.min(...trip, indoor))
    headlineBand = bandSteps(base, coldest) >= 2 ? coldest : base
  } else {
    base = bandFor(mean(outdoorFelt))
    coldest = bandFor(outLo)
    headlineBand = base
  }
  // never let the "coldest" band be warmer than the base
  if (bandSteps(coldest, base) > 0) coldest = base

  // ---- Outfit rows
  const outfit: OutfitRow[] = [
    { label: 'Top', icon: base.top.icon, options: base.top.options },
    { label: 'Bottom', icon: base.bottom.icon, options: base.bottom.options },
  ]

  const coldestLayer = coldest.layer
  let layer: OutfitRow | null = null
  if (coldestLayer) {
    if (inside) {
      layer = {
        label: bandSteps(base, coldest) >= 1 ? 'For getting there' : 'Layer',
        icon: coldestLayer.icon,
        options: coldestLayer.options,
        hint: bandSteps(base, coldest) >= 1 ? 'Easy to take off once you’re inside.' : undefined,
      }
    } else {
      const dipsLater = bandSteps(base, coldest) >= 1
      layer = {
        label: dipsLater ? 'Bring a layer' : 'Layer',
        icon: coldestLayer.icon,
        options: coldestLayer.options,
        hint: dipsLater
          ? `For when it drops to ${t(hours[loIdx].feelsLike)} around ${hourLabel(hours[loIdx].time)}.`
          : coldest.id === 'mild'
            ? 'Something light you can slip off.'
            : undefined,
      }
    }
  }
  if (c.rainLikely && !c.snowy) {
    const warmish = BANDS.indexOf(coldest) <= BANDS.indexOf(bandFor(63))
    layer = {
      label: 'Rain layer',
      icon: 'raincoat',
      options: warmish ? RAIN_LAYER_WARM : RAIN_LAYER_COLD,
      hint: warmish ? 'With a hood, ideally.' : `Warm enough for ${coldest.word} weather, with a hood.`,
    }
  }
  if (layer) outfit.push(layer)

  let shoes: OutfitRow = { label: 'Shoes', icon: coldest.shoes.icon, options: coldest.shoes.options }
  if (c.snowy) shoes = { label: 'Shoes', icon: 'boot', options: SNOW_SHOES }
  else if (c.rainLikely) shoes = { label: 'Shoes', icon: 'rainboot', options: RAIN_SHOES, hint: 'Something that doesn’t mind puddles.' }
  outfit.push(shoes)

  let onePiece = base.onePiece
  if (c.windy) onePiece = onePiece.filter((o) => !/sundress|skirt/.test(o))

  // ---- Extras ("don't forget")
  const extras: ExtraId[] = [...base.extras, ...coldest.extras]
  const sunOut = c.sunny && !c.allDark
  if (!inside && c.maxUV >= 6 && sunOut) extras.push('sunscreen')
  if (!inside && c.maxUV >= 8 && sunOut) extras.push('sunhat')
  if (c.rainLikely && !c.windy) extras.push('umbrella')
  if (c.rainMaybe) extras.push('compactUmbrella')
  if (c.windy && !inside) extras.push('hairtie')
  if (c.meanHumidity <= 30) extras.push('lipbalm')
  if (inside && outHi >= 80) extras.push('cardigan')
  if (!inside && outHi >= 80 && hours.length >= 3) extras.push('water')
  const finalExtras = [...new Set(extras)]
    .filter((id) => !((id === 'sunglasses' || id === 'sunhat') && !sunOut))
    .filter((id) => !(id === 'sunhat' && inside))
    .map((id) => ({ id, ...EXTRAS[id] }))

  // ---- Notes ("good to know")
  const notes: Note[] = []
  const feelsSwing = outHi - outLo
  const muggy = c.meanDewPoint >= 65 && outHi >= 72
  if (c.stormy) {
    notes.push({ icon: 'storm', title: 'Thunder possible', text: 'Try to be indoors if storms roll through, and skip the umbrella when there’s lightning.' })
  }
  if (c.snowy) {
    notes.push({ icon: 'snow', title: 'Snow', text: 'Waterproof boots with good grip, and gloves that can handle getting wet.' })
  } else if (c.rainLikely) {
    notes.push({
      icon: 'rain',
      title: c.windy ? 'Rain, sideways' : 'Rain on the way',
      text: c.windy
        ? 'It’s too gusty for an umbrella to survive. A hooded rain jacket holds up much better.'
        : 'Skip suede and long hems that drag in puddles. Darker colors hide splashes.',
    })
  } else if (c.rainMaybe) {
    notes.push({ icon: 'rain', title: 'Maybe a sprinkle', text: 'Probably dry, but a compact umbrella in your bag is cheap insurance.' })
  }
  if (!inside && outHi >= 90) {
    notes.push({ icon: 'heat', title: 'Real heat', text: 'Loose, light-colored clothes keep you coolest. Sip water and find shade when you can.' })
  }
  if (c.windy && !c.rainLikely) {
    notes.push({ icon: 'wind', title: 'Windy', text: 'Flowy skirts and dresses will want to fly. Pair them with bike shorts or pick pants today.' })
  } else if (c.breezy && !inside && outLo < 71) {
    notes.push({ icon: 'wind', title: 'Breezy', text: 'A jacket that zips or buttons blocks the wind better than an open cardigan.' })
  }
  if (!inside && feelsSwing >= 12 && coldest.layer) {
    notes.push({
      icon: 'swing',
      title: 'Big swing',
      text: `It feels like ${t(hours[hiIdx].feelsLike)} at its warmest and ${t(hours[loIdx].feelsLike)} at its coolest. Layers you can peel off and stash in a bag work best.`,
    })
  } else if (!inside && coldest.layer && c.sunsetAt && outdoorFelt[outdoorFelt.length - 1] < outdoorFelt[0] - 4) {
    notes.push({ icon: 'moon', title: 'After sunset', text: `It cools off once the sun goes down around ${hourLabel(c.sunsetAt)}, so keep that layer handy.` })
  }
  if (!inside && plan.pace === 'still' && outLo < 63) {
    notes.push({ icon: 'still', title: 'Sitting still', text: 'You’ll feel colder than if you were walking around. A blanket scarf or an extra layer to drape over your lap is lovely.' })
  } else if (!inside && plan.pace === 'still' && outHi >= 80) {
    notes.push({ icon: 'sun', title: 'Sitting in the sun', text: 'Grab a shady spot if you can; sitting in direct sun feels much hotter than the number.' })
  } else if (!inside && plan.pace === 'moving' && outLo < 60) {
    notes.push({ icon: 'moving', title: 'You’ll warm up', text: 'Walking heats you up, so it’s fine to feel a touch chilly when you first step out.' })
  } else if (!inside && plan.pace === 'moving' && outHi >= 76) {
    notes.push({ icon: 'moving', title: 'On the move', text: 'Moving around in the warmth gets sweaty fast, so lean lighter and breathable.' })
  }
  if (inside) {
    if (outHi >= 80) {
      notes.push({ icon: 'indoor', title: 'AC chill', text: 'Indoors will probably be air-conditioned. A cardigan or light scarf in your bag is a lifesaver.' })
    } else if (bandSteps(base, coldest) >= 1) {
      notes.push({
        icon: 'indoor',
        title: 'Warm inside',
        text:
          plan.pace === 'moving'
            ? 'Moving around indoors heats you up, so skip the bulky sweater under your coat.'
            : 'Inside is cozy, so wear something comfy under your outer layer and take it off when you arrive.',
      })
    } else if (plan.pace === 'still') {
      notes.push({ icon: 'indoor', title: 'Sitting inside', text: 'Rooms can feel cool when you’re sitting for a while. A light layer within reach helps.' })
    }
  }
  if (muggy) {
    notes.push({ icon: 'humid', title: 'Sticky out', text: 'Breathable cotton and linen are your friends. Silk and polyester show sweat.' })
  } else if (c.meanHumidity >= 85 && outLo < 60 && !c.rainLikely) {
    notes.push({ icon: 'humid', title: 'Damp chill', text: 'Damp air feels colder than it reads. Wool keeps you warmer than cotton today.' })
  } else if (c.meanHumidity <= 30) {
    notes.push({ icon: 'dry', title: 'Dry air', text: 'Very dry today. Lip balm and a little lotion will help.' })
  }
  if (!inside && c.maxUV >= 6 && sunOut) {
    notes.push({
      icon: 'sun',
      title: c.maxUV >= 8 ? 'Strong sun' : 'Sunny',
      text: c.maxUV >= 8 ? 'The UV is high. Sunscreen, a hat and sunglasses.' : 'Strong enough for sunscreen on your face and shoulders.',
    })
  }
  if (c.foggy && !c.rainLikely) {
    notes.push({ icon: 'fog', title: 'Foggy', text: 'Fog is damp and cool, so a layer helps even when the number looks fine.' })
  }

  // ---- Headline
  let headline = headlineBand.headline
  let mood: Mood = headlineBand.mood
  if (c.snowy) {
    headline = 'Snow-boot weather'
    mood = 'snowy'
  } else if (c.rainLikely) {
    headline = c.windy ? 'Hood-up weather' : 'Umbrella weather'
    mood = 'rainy'
  }

  // ---- Vibe line ("Chilly and breezy") — describes the outdoors
  const outBand = bandFor(mean(hours.map((h) => h.feelsLike)))
  const traits: string[] = []
  if (c.snowy) traits.push('snowy')
  else if (c.rainLikely) traits.push('rainy')
  if (c.windy) traits.push('windy')
  else if (c.breezy) traits.push('breezy')
  if (muggy) traits.push('muggy')
  if (c.foggy && !c.rainLikely) traits.push('foggy')
  const words = [outBand.word, ...traits]
  const vibe = cap(words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : words[0])

  const feels = hours.map((h) => h.feelsLike)
  const lo = t(Math.min(...feels))
  const hi = t(Math.max(...feels))
  const feelsRange = lo === hi ? `feels like ${lo}` : `feels like ${lo} to ${hi}`

  return {
    headline,
    mood,
    vibe,
    feelsRange,
    story: tellStory(hours, c, units, now),
    outfit,
    onePiece,
    extras: finalExtras,
    notes,
  }
}
