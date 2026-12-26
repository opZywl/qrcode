import { createQrReader } from "./reader"
import { renderScene } from "./render"
import type { QrScene } from "./scene"

export type SceneCheck = "ok" | "failed" | "unavailable"

const MODULE_SIZES = [6, 4, 9]
const MAX_SIDE = 1600

const reader = createQrReader()

export async function checkScene(scene: QrScene, value: string, isCancelled: () => boolean): Promise<SceneCheck> {
  try {
    for (const moduleSize of MODULE_SIZES) {
      const scale = Math.min(moduleSize / scene.code.module, MAX_SIDE / Math.max(scene.width, scene.height))
      const canvas = await renderScene(scene, { scale, backdrop: "#ffffff" })
      const context = canvas.getContext("2d")
      if (!context || isCancelled()) {
        return "unavailable"
      }
      const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height)
      const read = await reader.read({ kind: "pixels", image: { data, width, height } })
      if (read?.text === value) {
        return "ok"
      }
    }
    return "failed"
  } catch {
    return "unavailable"
  }
}
