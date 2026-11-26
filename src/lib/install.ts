// Getting FeatherWeather onto the home screen.
//
// - Chromium browsers (Android Chrome, Edge, Samsung Internet, desktop Chrome)
//   fire `beforeinstallprompt`; we hold onto it and fire it from our own button.
// - iOS has no install API at all, so we show Share → Add to Home Screen steps.
// - Once launched from the home screen, none of this shows.
import { useSyncExternalStore } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: BeforeInstallPromptEvent | null = null
let installed = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

// Registered at import time: the event can fire before React has mounted.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault() // keep Chrome's own mini-infobar out of the way; we show ours
    deferred = e as BeforeInstallPromptEvent
    emit()
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    installed = true
    emit()
  })
}

export function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function isIOS(): boolean {
  const ua = navigator.userAgent
  // iPadOS reports itself as a Mac, so also check for a touch screen.
  return /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export type InstallMode = 'none' | 'prompt' | 'ios'

function snapshot(): InstallMode {
  if (installed || isStandalone()) return 'none'
  if (deferred) return 'prompt'
  if (isIOS()) return 'ios'
  return 'none'
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function useInstallMode(): InstallMode {
  return useSyncExternalStore(subscribe, snapshot, () => 'none')
}

/** Opens the browser's install dialog. Resolves true if she said yes. */
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false
  const e = deferred
  deferred = null // each event can only be used once
  emit()
  await e.prompt()
  const { outcome } = await e.userChoice
  return outcome === 'accepted'
}
