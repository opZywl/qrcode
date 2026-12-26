const IDLE_LIMIT_MS = 4000
const FALLBACK_DELAY_MS = 1500

type NavigatorWithConnection = Navigator & { connection?: { saveData?: boolean } }

export function savesData(): boolean {
  return (navigator as NavigatorWithConnection).connection?.saveData === true
}

export function whenIdle(run: () => void): () => void {
  if (typeof window.requestIdleCallback !== "function") {
    const timer = window.setTimeout(run, FALLBACK_DELAY_MS)
    return () => window.clearTimeout(timer)
  }
  const request = window.requestIdleCallback(run, { timeout: IDLE_LIMIT_MS })
  return () => window.cancelIdleCallback(request)
}
