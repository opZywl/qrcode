import { useEffect } from "react"
import { savesData, whenIdle } from "@/lib/idle"
import type { Part } from "@/lib/part"

export function useIdleParts(parts: readonly Part<unknown>[], essentials: readonly Part<unknown>[]) {
  useEffect(
    () => whenIdle(() => (savesData() ? essentials : parts).forEach((part) => void part.prepare().catch(() => undefined))),
    [parts, essentials],
  )
}
