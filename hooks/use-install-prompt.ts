import { useSyncExternalStore } from "react"

interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>
}

export type InstallState = "manual" | "available" | "asked"

const listeners = new Set<() => void>()
let offer: InstallPromptEvent | null = null
let state: InstallState = "manual"

function change(next: InstallPromptEvent | null) {
  offer = next
  state = next ? "available" : "asked"
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export async function install() {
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

export function useInstallState(): InstallState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => "manual",
  )
}
