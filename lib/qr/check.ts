import { renderScene } from "./render"
import type { QrScene } from "./scene"

export type SceneCheck = "ok" | "failed" | "unavailable"

const MODULE_SIZES = [6, 4, 9]
const MAX_SIDE = 1600

export async function checkScene(scene: QrScene, value: string): Promise<SceneCheck> {
  try {
    const { readPixels } = await import("./scan")
    for (const moduleSize of MODULE_SIZES) {
      const scale = Math.min(moduleSize / scene.code.module, MAX_SIDE / Math.max(scene.width, scene.height))
      const canvas = await renderScene(scene, { scale, backdrop: "#ffffff" })
      const context = canvas.getContext("2d")
      if (!context) {
        return "unavailable"
      }
      const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height)
      if (readPixels({ data, width, height })?.text === value) {
        return "ok"
      }
    }
    return "failed"
  } catch {
    return "unavailable"
  }
}
