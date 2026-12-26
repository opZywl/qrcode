import { useEffect } from "react"
import { runsAsApp } from "@/hooks/use-install-prompt"
import { savesData, whenIdle } from "@/lib/idle"

function keepCopy() {
  navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => undefined)
}

export function useOfflineCopy(inUse: boolean) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) {
      return
    }
    if (runsAsApp() || (inUse && !savesData())) {
      return whenIdle(keepCopy)
    }
    window.addEventListener("appinstalled", keepCopy, { once: true })
    return () => window.removeEventListener("appinstalled", keepCopy)
  }, [inUse])
}
