import type { ReaderImage } from "./reader"
import { PHOTO_SIZES, type PixelImage, type ScanRegion } from "./scan"

type RegionCanvas = OffscreenCanvas | HTMLCanvasElement

const LARGEST_BITMAP = 4096

export const HAS_OFFSCREEN_CANVAS = typeof OffscreenCanvas !== "undefined"
export const PHOTO_SIDE_LIMIT = HAS_OFFSCREEN_CANVAS ? LARGEST_BITMAP : PHOTO_SIZES[0]

export function createRegionCanvas(): RegionCanvas {
  return HAS_OFFSCREEN_CANVAS ? new OffscreenCanvas(1, 1) : document.createElement("canvas")
}

function drawRegion(
  canvas: RegionCanvas,
  source: CanvasImageSource,
  width: number,
  height: number,
  region: ScanRegion,
  willReadFrequently: boolean,
): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D {
  canvas.width = region.outputWidth
  canvas.height = region.outputHeight
  const context = canvas.getContext("2d", { willReadFrequently }) as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null
  if (!context) {
    throw new Error("canvas")
  }
  const scaleX = region.outputWidth / region.width
  const scaleY = region.outputHeight / region.height
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = "high"
  context.drawImage(source, -region.x * scaleX, -region.y * scaleY, width * scaleX, height * scaleY)
  return context
}

export function regionPixels(canvas: RegionCanvas, source: CanvasImageSource, width: number, height: number, region: ScanRegion): PixelImage {
  return drawRegion(canvas, source, width, height, region, true).getImageData(0, 0, canvas.width, canvas.height)
}

export function regionImage(canvas: RegionCanvas, source: CanvasImageSource, width: number, height: number, region: ScanRegion): ReaderImage {
  if (!("transferToImageBitmap" in canvas)) {
    const { data, width: outputWidth, height: outputHeight } = regionPixels(canvas, source, width, height, region)
    return { data, width: outputWidth, height: outputHeight }
  }
  drawRegion(canvas, source, width, height, region, false)
  return canvas.transferToImageBitmap()
}
