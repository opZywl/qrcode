import { useSyncExternalStore } from "react"

interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>
}

const listeners = new Set<() => void>()
let offer: InstallPromptEvent | null = null

function change(next: InstallPromptEvent | null) {
  offer = next
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

async function install() {
  const current = offer
  change(null)
  await current?.prompt()
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault()
    change(event as InstallPromptEvent)
  })
  window.addEventListener("appinstalled", () => change(null))
}

export function runsAsApp(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches
}

export function useInstallPrompt(): (() => Promise<void>) | null {
  const available = useSyncExternalStore(
    subscribe,
    () => offer !== null,
    () => false,
  )
  return available ? install : null
}
