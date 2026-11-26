import type { ReactNode } from 'react'
import { promptInstall, useInstallMode } from '../lib/install'
import { useStored } from '../lib/storage'

/** iOS-style share glyph: a tray with an arrow out the top. */
const ShareGlyph = () => (
  <svg viewBox="0 0 24 24" className="inline h-5 w-5 -translate-y-0.5 text-[#2f6fb3]" aria-hidden="true">
    <path d="M8 9 H6.5 Q5 9 5 10.5 V19.5 Q5 21 6.5 21 H17.5 Q19 21 19 19.5 V10.5 Q19 9 17.5 9 H16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M12 3 V14 M8.5 6.5 L12 3 L15.5 6.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const AddGlyph = () => (
  <svg viewBox="0 0 24 24" className="inline h-5 w-5 -translate-y-0.5 text-ink" aria-hidden="true">
    <rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 8.5 V15.5 M8.5 12 H15.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
)

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <span className="blob flex h-7 w-7 shrink-0 items-center justify-center bg-orange font-display text-sm text-ink">{n}</span>
      <span className="pt-0.5 leading-snug">{children}</span>
    </li>
  )
}

/**
 * Nudges her to put FeatherWeather on the home screen. Shows nothing once it's
 * installed, when the browser can't install, or after "Not now".
 */
export default function InstallHint({ className = '' }: { className?: string }) {
  const mode = useInstallMode()
  const [dismissed, setDismissed] = useStored('installDismissed', false)
  if (mode === 'none' || dismissed) return null

  return (
    <aside className={`rounded-3xl border-2 border-dashed border-ink/25 bg-white/70 p-4 text-ink ${className}`} aria-label="Add to home screen">
      <p className="font-display text-xl">Keep me on your home screen</p>

      {mode === 'prompt' ? (
        <>
          <p className="mt-1 leading-snug">Then I’m one tap away, like any other app, and I work offline too.</p>
          <div className="mt-3 flex items-center gap-4">
            <button
              type="button"
              onClick={() => void promptInstall()}
              className="rounded-2xl bg-red px-5 py-2.5 font-display text-lg text-cream shadow-[0_4px_0_var(--color-red-dk)] active:translate-y-1 active:shadow-none"
            >
              Add to home screen
            </button>
            <button type="button" onClick={() => setDismissed(true)} className="font-bold text-ink-soft">
              Not now
            </button>
          </div>
        </>
      ) : (
        <>
          <ol className="mt-2 space-y-2">
            <Step n={1}>
              Tap <ShareGlyph /> <b>Share</b> in Safari. On newer iPhones it may be inside the <b>···</b> menu.
            </Step>
            <Step n={2}>
              Scroll down and pick <AddGlyph /> <b>Add to Home Screen</b>.
            </Step>
            <Step n={3}>
              Tap <b>Add</b>, then open me from your home screen.
            </Step>
          </ol>
          <button type="button" onClick={() => setDismissed(true)} className="mt-3 font-bold text-ink-soft">
            Not now
          </button>
        </>
      )}
    </aside>
  )
}
