import { useEffect } from "react"
import type { Part } from "@/lib/part"

const IDLE_LIMIT_MS = 4000
const FALLBACK_DELAY_MS = 1500

type NavigatorWithConnection = Navigator & { connection?: { saveData?: boolean } }

export function useIdleParts(parts: readonly Part<unknown>[]) {
  useEffect(() => {
    if ((navigator as NavigatorWithConnection).connection?.saveData) {
      return
    }
    const prepare = () => parts.forEach((part) => void part.prepare().catch(() => undefined))
    if (typeof window.requestIdleCallback !== "function") {
      const timer = window.setTimeout(prepare, FALLBACK_DELAY_MS)
      return () => window.clearTimeout(timer)
    }
    const request = window.requestIdleCallback(prepare, { timeout: IDLE_LIMIT_MS })
    return () => window.cancelIdleCallback(request)
  }, [parts])
}
