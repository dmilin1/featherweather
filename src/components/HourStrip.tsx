import { useEffect, useRef } from 'react'
import { hourShort, temp, type Units } from '../lib/units'
import { skyOf, type Hour } from '../lib/weather'
import { Glyph, skyGlyph } from './Icons'

interface Props {
  hours: Hour[]
  start: number
  duration: number
  units: Units
  onPick: (i: number) => void
}

const dayFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short' })

/**
 * The next 24 hours, scrollable sideways. The highlighted run is her trip;
 * tapping an hour moves the start there.
 */
export default function HourStrip({ hours, start, duration, units, onPick }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  const end = start + duration - 1

  // Keep the start of the trip in view when it changes from the sentence picker.
  useEffect(() => {
    const box = scroller.current
    const el = box?.children[start] as HTMLElement | undefined
    if (!box || !el) return
    const outer = box.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    if (r.left < outer.left || r.right > outer.right) {
      // honours the strip's scroll-padding, so it lands clear of the edge/safe area
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' })
    }
  }, [start])

  return (
    <div>
      <div ref={scroller} className="no-scrollbar px-safe-4 flex snap-x overflow-x-auto pb-2" role="group" aria-label="Pick when you leave">
        {hours.map((h, i) => {
          const inTrip = i >= start && i <= end
          const midnight = new Date(h.time).getHours() === 0
          const rain = Math.round(h.rainChance / 10) * 10
          return (
            <button
              key={h.time}
              type="button"
              onClick={() => onPick(i)}
              aria-pressed={i === start}
              aria-label={`${hourShort(h.time)}, ${temp(h.temp, units)}${rain >= 20 ? `, ${rain}% chance of rain` : ''}`}
              className={[
                'flex w-[3.4rem] shrink-0 snap-start flex-col items-center gap-0.5 py-2 transition-colors',
                inTrip ? 'bg-cream' : 'hover:bg-sage-lt',
                i === start ? 'rounded-l-2xl' : '',
                i === end ? 'rounded-r-2xl' : '',
                !inTrip ? 'rounded-2xl' : '',
              ].join(' ')}
            >
              <span className={`text-xs font-bold ${midnight ? 'text-red-dk' : 'text-ink-soft'}`}>
                {i === 0 ? 'Now' : midnight ? dayFmt.format(h.time) : hourShort(h.time)}
              </span>
              <Glyph name={skyGlyph(skyOf(h), h.isDay)} size={32} />
              <span className="font-display text-lg leading-none text-ink">{temp(h.temp, units)}</span>
              <span className="h-4 text-[0.7rem] font-bold text-[#3f6c95]">{rain >= 20 ? `${rain}%` : ''}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
