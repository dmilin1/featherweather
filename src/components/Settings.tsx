import { useEffect, useRef } from 'react'
import type { Prefs, Sensitivity } from '../lib/advice'
import type { Place } from '../lib/location'
import type { Units } from '../lib/units'
import PlacePicker from './PlacePicker'

interface Props {
  open: boolean
  onClose: () => void
  prefs: Prefs
  onPrefs: (p: Prefs) => void
  place: Place | null
  onPlace: (p: Place) => void
  onLocate: () => Promise<void>
}

function Choice<T extends string>({
  name,
  value,
  options,
  onChange,
}: {
  name: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div role="radiogroup" aria-label={name} className="flex gap-2">
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`flex-1 rounded-2xl px-3 py-2.5 font-display text-lg transition ${
              on ? 'bg-sage text-ink shadow-[0_3px_0_var(--color-sage-dk)]' : 'bg-white text-ink-soft shadow-[0_3px_0_var(--color-shade)]'
            }`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

const SENSITIVITY_NOTE: Record<Sensitivity, string> = {
  cold: 'Suggestions lean a little warmer for you.',
  average: 'Suggestions are for most people.',
  warm: 'Suggestions lean a little lighter for you.',
}

export default function Settings({ open, onClose, prefs, onPrefs, place, onPlace, onLocate }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && onClose()}
      aria-label="Settings"
      className="mx-auto mb-0 mt-auto w-full max-w-app rounded-t-[2rem] bg-paper p-0 text-ink backdrop:bg-ink/40"
    >
      <div className="pb-safe px-safe-5 pt-3">
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-shade" />
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl">Settings</h2>
          <button type="button" onClick={onClose} className="rounded-xl px-3 py-1 font-display text-lg text-red-dk">
            Done
          </button>
        </div>

        <h3 className="mt-5 font-bold text-ink-soft">I usually run…</h3>
        <div className="mt-2">
          <Choice<Sensitivity>
            name="How warm you run"
            value={prefs.sensitivity}
            onChange={(sensitivity) => onPrefs({ ...prefs, sensitivity })}
            options={[
              { value: 'cold', label: 'cold' },
              { value: 'average', label: 'just right' },
              { value: 'warm', label: 'warm' },
            ]}
          />
        </div>
        <p className="mt-2 text-sm text-ink-soft">{SENSITIVITY_NOTE[prefs.sensitivity]}</p>

        <h3 className="mt-6 font-bold text-ink-soft">Units</h3>
        <div className="mt-2">
          <Choice<Units>
            name="Units"
            value={prefs.units}
            onChange={(units) => onPrefs({ ...prefs, units })}
            options={[
              { value: 'imperial', label: '°F · mph' },
              { value: 'metric', label: '°C · km/h' },
            ]}
          />
        </div>

        <h3 className="mt-6 font-bold text-ink-soft">
          Location{place && <span className="font-normal">: {place.name}</span>}
        </h3>
        <div className="mt-2 pb-2">
          <PlacePicker
            onLocate={async () => {
              await onLocate()
              onClose()
            }}
            onPick={(p) => {
              onPlace(p)
              onClose()
            }}
          />
        </div>
      </div>
    </dialog>
  )
}
