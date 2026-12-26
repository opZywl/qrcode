import { useEffect, useState } from "react"
import { checkScene, type SceneCheck } from "@/lib/qr/check"
import type { QrScene } from "@/lib/qr/scene"

const DELAY_MS = 350

export function useSceneCheck(scene: QrScene | null, valor: string, pronto: boolean): SceneCheck | "checking" {
  const [result, setResult] = useState<{ scene: QrScene; valor: string; check: SceneCheck } | null>(null)

  useEffect(() => {
    if (!scene || !pronto) {
      return
    }
    let cancelled = false
    const timer = window.setTimeout(async () => {
      const check = await checkScene(scene, valor, () => cancelled)
      if (!cancelled) {
        setResult({ scene, valor, check })
      }
    }, DELAY_MS)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [pronto, scene, valor])

  return result && result.scene === scene && result.valor === valor ? result.check : "checking"
}
