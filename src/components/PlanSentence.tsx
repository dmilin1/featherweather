import type { Pace, Where } from '../lib/advice'
import { hourLabel, isTomorrow } from '../lib/units'
import type { Hour } from '../lib/weather'

interface PillProps<T extends string | number> {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
  display: string
}

/**
 * A word in the sentence you can tap to change. The visible text is a span;
 * a transparent native <select> sits on top so phones get their own picker.
 */
function Pill<T extends string | number>({ label, value, options, onChange, display }: PillProps<T>) {
  return (
    <span className="relative inline-flex items-baseline whitespace-nowrap rounded-xl bg-cream px-2 py-0.5 leading-[1.15] text-ink shadow-[0_3px_0_var(--color-shade)] focus-within:outline-3 focus-within:outline-orange">
      {display}
      <svg viewBox="0 0 12 8" className="ml-1.5 h-2 w-3 self-center text-orange" aria-hidden="true">
        <path d="M1.5 1.5 L6 6 L10.5 1.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <select
        aria-label={label}
        value={String(value)}
        onChange={(e) => {
          const picked = options.find((o) => String(o.value) === e.target.value)
          if (picked) onChange(picked.value)
        }}
        className="absolute inset-0 cursor-pointer appearance-none opacity-0"
      >
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </span>
  )
}

interface Props {
  hours: Hour[]
  start: number
  duration: number
  where: Where
  pace: Pace
  now: number
  onStart: (i: number) => void
  onDuration: (h: number) => void
  onWhere: (w: Where) => void
  onPace: (p: Pace) => void
}

export function startLabel(hours: Hour[], i: number, now: number) {
  if (i === 0) return 'now'
  const t = hours[i].time
  return `at ${hourLabel(t)}${isTomorrow(t, now) ? ' tomorrow' : ''}`
}

export default function PlanSentence({ hours, start, duration, where, pace, now, onStart, onDuration, onWhere, onPace }: Props) {
  const maxDuration = hours.length - start
  const startOptions = hours.map((_, i) => ({ value: i, label: startLabel(hours, i, now) }))
  const durationOptions = Array.from({ length: maxDuration }, (_, i) => ({
    value: i + 1,
    label: i === 0 ? '1 hour' : `${i + 1} hours`,
  }))

  return (
    <p className="font-display text-[1.45rem] leading-[2.15] text-ink">
      Heading out{' '}
      <Pill label="When you leave" value={start} options={startOptions} onChange={onStart} display={startLabel(hours, start, now)} />{' '}
      for{' '}
      <Pill
        label="How long you’ll be out"
        value={duration}
        options={durationOptions}
        onChange={onDuration}
        display={duration === 1 ? '1 hour' : `${duration} hours`}
      />
      , mostly{' '}
      <Pill
        label="Inside or outside"
        value={where}
        options={[
          { value: 'outside', label: 'outside' },
          { value: 'inside', label: 'inside' },
        ]}
        onChange={onWhere}
        display={where}
      />{' '}
      and{' '}
      <Pill
        label="Moving or sitting"
        value={pace}
        options={[
          { value: 'moving', label: 'on the move' },
          { value: 'still', label: 'sitting still' },
        ]}
        onChange={onPace}
        display={pace === 'moving' ? 'on the move' : 'sitting still'}
      />
      .
    </p>
  )
}
