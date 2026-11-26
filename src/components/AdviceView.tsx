import { useState } from 'react'
import type { Advice } from '../lib/advice'
import { ItemIconSvg, NoteGlyph } from './Icons'

const base = import.meta.env.BASE_URL

function Goose({ mood }: { mood: Advice['mood'] }) {
  const [failed, setFailed] = useState<string | null>(null)
  const src = failed === mood ? `${base}geese/walking.webp` : `${base}geese/${mood}.webp`
  return (
    <div className="blob relative -mt-20 h-40 w-40 shrink-0 overflow-hidden bg-sage-lt ring-[6px] ring-paper">
      <img key={src} src={src} alt="" onError={() => setFailed(mood)} className="h-full w-full animate-pop object-cover" />
    </div>
  )
}

/** "a, b, or c" with the "or"s softened */
function Options({ options }: { options: string[] }) {
  return (
    <>
      {options.map((o, i) => (
        <span key={o}>
          {i > 0 && <span className="text-ink-soft">{i === options.length - 1 ? ', or ' : ', '}</span>}
          {o}
        </span>
      ))}
    </>
  )
}

function Squiggle() {
  return (
    <svg viewBox="0 0 120 10" className="mt-0.5 h-2.5 w-28 text-orange" aria-hidden="true">
      <path d="M2 6 Q12 1 22 6 T42 6 T62 6 T82 6 T102 6 T118 5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

function Heading({ children }: { children: string }) {
  return (
    <div className="mb-3 mt-9">
      <h2 className="font-display text-2xl text-ink">{children}</h2>
      <Squiggle />
    </div>
  )
}

const tilt = ['-rotate-2', 'rotate-1', '-rotate-1', 'rotate-2', 'rotate-0']

export default function AdviceView({ advice }: { advice: Advice }) {
  const { headline, mood, vibe, feelsRange, story, outfit, onePiece, extras, notes } = advice
  const bottomIdx = outfit.findIndex((r) => r.label === 'Bottom')

  return (
    <article>
      {/* side by side normally; the headline drops under the goose on narrow screens */}
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
        <Goose mood={mood} />
        <div className="min-w-[10.5rem] flex-1 pb-1">
          <h1 key={headline} className="animate-pop font-display text-[2rem] font-extrabold leading-[1.05] text-red-dk">
            {headline}
          </h1>
        </div>
      </div>

      <p className="mt-5 text-lg font-bold text-ink">
        {vibe}, <span className="font-semibold text-ink-soft">{feelsRange}.</span>
      </p>
      <p className="mt-2 text-[1.05rem] leading-relaxed text-ink">{story}</p>

      <Heading>What to wear</Heading>
      <ul className="divide-y-2 divide-dashed divide-shade border-y-2 border-dashed border-shade">
        {outfit.map((row, i) => (
          <li key={row.label}>
            <div className="flex gap-3 py-3">
              <ItemIconSvg name={row.icon} size={44} className="shrink-0" />
              <div className="min-w-0 pt-0.5">
                <p className="leading-snug">
                  <span className="font-display text-ink">{row.label}: </span>
                  <Options options={row.options} />
                </p>
                {row.hint && <p className="mt-0.5 text-sm italic text-ink-soft">{row.hint}</p>}
              </div>
            </div>
            {i === bottomIdx && onePiece.length > 0 && (
              <div className="flex gap-3 border-t-2 border-dashed border-shade py-3">
                <ItemIconSvg name="dress" size={44} className="shrink-0" />
                <p className="pt-0.5 leading-snug">
                  <span className="font-display text-ink">Or instead: </span>
                  <Options options={onePiece} />
                </p>
              </div>
            )}
          </li>
        ))}
      </ul>

      {extras.length > 0 && (
        <>
          <Heading>Don’t forget</Heading>
          <ul className="flex flex-wrap gap-3">
            {extras.map((e, i) => (
              <li
                key={e.id}
                className={`flex items-center gap-2 rounded-2xl bg-white py-1.5 pl-1.5 pr-3.5 shadow-[0_3px_0_var(--color-shade)] ${tilt[i % tilt.length]}`}
              >
                <ItemIconSvg name={e.icon} size={34} />
                <span className="text-[0.95rem] font-bold text-ink">{e.label}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {notes.length > 0 && (
        <>
          <Heading>Good to know</Heading>
          <ul className="space-y-4">
            {notes.map((n) => (
              <li key={n.title} className="flex gap-3">
                <span className="blob flex h-11 w-11 shrink-0 items-center justify-center bg-sage">
                  <NoteGlyph name={n.icon} size={30} />
                </span>
                <p className="leading-snug">
                  <span className="font-display text-ink">{n.title}. </span>
                  <span className="text-ink">{n.text}</span>
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  )
}
