import { useEffect, useMemo, useState } from 'react'
import AdviceView from './components/AdviceView'
import HourStrip from './components/HourStrip'
import InstallHint from './components/InstallHint'
import { FeatherIcon, PinIcon, RefreshIcon } from './components/Icons'
import PlacePicker from './components/PlacePicker'
import PlanSentence from './components/PlanSentence'
import Settings from './components/Settings'
import { advise, type Pace, type Prefs, type Where } from './lib/advice'
import { useForecast, useNow, usePlace } from './lib/hooks'
import { useStored } from './lib/storage'
import { next24 } from './lib/weather'

const base = import.meta.env.BASE_URL

function WalkingGoose({ className = '' }: { className?: string }) {
  return (
    <div className={`blob overflow-hidden bg-sage-lt ${className}`}>
      <img src={`${base}geese/walking.webp`} alt="" className="h-full w-full object-cover" />
    </div>
  )
}

function Welcome({ onPick, onLocate }: Parameters<typeof PlacePicker>[0]) {
  return (
    <main className="pt-safe pb-safe px-safe-5 mx-auto flex min-h-dvh max-w-app flex-col">
      <WalkingGoose className="mt-6 h-48 w-48 self-start" />
      <h1 className="mt-6 font-display text-[2.4rem] leading-tight text-ink">Hi there!</h1>
      <p className="mt-2 text-xl leading-snug text-ink">
        Tell me where you are, and I’ll tell you exactly what to wear while you’re out.
      </p>
      <div className="mt-8">
        <PlacePicker onPick={onPick} onLocate={onLocate} />
      </div>
      <InstallHint className="mt-8" />
    </main>
  )
}

const SLOW_AFTER_MS = 8_000

function Waiting({ error, detail, onRetry }: { error: string | null; detail: string | null; onRetry: () => void }) {
  // After a few seconds of waiting, admit it and offer a way out.
  const [slow, setSlow] = useState(false)
  const [tries, setTries] = useState(0)
  useEffect(() => {
    if (error) return
    setSlow(false)
    const id = setTimeout(() => setSlow(true), SLOW_AFTER_MS)
    return () => clearTimeout(id)
  }, [error, tries])

  const retry = () => {
    setTries((t) => t + 1)
    onRetry()
  }
  const tryAgain = (
    <button
      type="button"
      onClick={retry}
      className="mt-5 rounded-2xl bg-red px-6 py-3 font-display text-xl text-cream shadow-[0_4px_0_var(--color-red-dk)] active:translate-y-1 active:shadow-none"
    >
      Try again
    </button>
  )

  return (
    <div className="px-safe-5 flex flex-col items-start py-16" aria-live="polite">
      <WalkingGoose className={`h-36 w-36 ${error ? '' : 'animate-waddle'}`} />
      {error ? (
        <>
          <p className="mt-6 font-display text-2xl text-ink">Hmm, no luck.</p>
          <p className="mt-1 text-lg text-ink">{error}</p>
          {tryAgain}
          {detail && (
            <p className="mt-6 whitespace-pre-line text-sm text-ink">
              <span className="font-bold">What went wrong:</span>
              {'\n'}
              {detail}
            </p>
          )}
        </>
      ) : (
        <>
          <p className="mt-6 font-display text-2xl text-ink">Peeking at the sky…</p>
          {slow && (
            <>
              <p className="mt-1 text-lg text-ink">This is taking a while. The weather service seems slow right now.</p>
              {tryAgain}
            </>
          )}
        </>
      )}
    </div>
  )
}

function ago(ms: number, now: number) {
  const mins = Math.round((now - ms) / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const h = Math.round(mins / 60)
  return `${h} hour${h > 1 ? 's' : ''} ago`
}

export default function App() {
  const now = useNow()
  const { place, setPlace, locate } = usePlace()
  const { state, retry } = useForecast(place, now)

  const [prefs, setPrefs] = useStored<Prefs>('prefs', { units: 'imperial', sensitivity: 'average' })
  const [where, setWhere] = useStored<Where>('where', 'outside')
  const [pace, setPace] = useStored<Pace>('pace', 'moving')
  const [wantedDuration, setDuration] = useStored('duration', 8)
  const [startTime, setStartTime] = useState<number | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const hours = useMemo(() => (state.forecast ? next24(state.forecast, now) : []), [state.forecast, now])
  // Remember the chosen hour by its time so it doesn't drift as the clock rolls on.
  const startIdx = Math.max(0, startTime == null ? 0 : hours.findIndex((h) => h.time === startTime))
  const setStart = (i: number) => setStartTime(i === 0 ? null : (hours[i]?.time ?? null))
  const duration = Math.max(1, Math.min(wantedDuration, hours.length - startIdx))
  const trip = hours.slice(startIdx, startIdx + duration)

  const advice = useMemo(
    () => (trip.length ? advise(trip, { where, pace }, prefs, now) : null),
    // trip is derived from these
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hours, startIdx, duration, where, pace, prefs, now],
  )

  if (!place) return <Welcome onPick={setPlace} onLocate={locate} />

  return (
    <div className="mx-auto min-h-dvh max-w-app">
      <header className="pt-safe px-safe-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="flex min-w-0 items-center gap-1 rounded-xl py-1 pl-1 pr-2 font-display text-lg text-ink"
          aria-label={`Location: ${place.name}. Change location`}
        >
          <PinIcon size={24} className="shrink-0" />
          <span className="truncate">{place.name}</span>
        </button>
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="blob flex h-11 w-11 items-center justify-center bg-sage-dk/40"
          aria-label="Settings"
        >
          <FeatherIcon size={30} />
        </button>
      </header>

      {state.status !== 'ready' || !advice ? (
        <Waiting
          error={state.status === 'error' ? state.error : null}
          detail={state.status === 'error' ? state.detail : null}
          onRetry={retry}
        />
      ) : (
        <>
          <section className="px-safe-4 pt-3">
            <PlanSentence
              hours={hours}
              start={startIdx}
              duration={duration}
              where={where}
              pace={pace}
              now={now}
              onStart={setStart}
              onDuration={setDuration}
              onWhere={setWhere}
              onPace={setPace}
            />
          </section>

          <section className="mt-3" aria-label="Next 24 hours">
            <HourStrip hours={hours} start={startIdx} duration={duration} units={prefs.units} onPick={setStart} />
          </section>

          <div className="mt-16">
            <div className="scallop" />
            <main className="pb-safe px-safe-5 bg-paper pt-2">
              <AdviceView advice={advice} />
              <InstallHint className="mt-10" />

              <footer className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-shade pt-4 text-sm text-ink-soft">
                <button type="button" onClick={retry} className="flex items-center gap-1.5 rounded-lg py-1 font-bold">
                  <RefreshIcon size={16} className={state.refreshing ? 'animate-spin' : ''} />
                  {state.refreshing ? 'Updating…' : `Updated ${ago(state.forecast.fetchedAt, now)}`}
                </button>
                {state.forecast.source === 'nws' ? (
                  <a href="https://www.weather.gov/" target="_blank" rel="noreferrer" className="underline decoration-shade underline-offset-2">
                    Weather by the National Weather Service
                  </a>
                ) : (
                  <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="underline decoration-shade underline-offset-2">
                    Weather by Open-Meteo
                  </a>
                )}
                {state.error && <p className="w-full text-red-dk">{state.error} Showing the last forecast.</p>}
              </footer>
            </main>
          </div>
        </>
      )}

      <Settings
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        prefs={prefs}
        onPrefs={setPrefs}
        place={place}
        onPlace={setPlace}
        onLocate={locate}
      />
    </div>
  )
}
