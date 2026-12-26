import type { PixelImage, ScanRegion } from "@/lib/qr/scan"

export function renderRegion(
  canvas: HTMLCanvasElement,
  source: CanvasImageSource,
  width: number,
  height: number,
  region: ScanRegion,
): PixelImage | null {
  canvas.width = region.outputWidth
  canvas.height = region.outputHeight
  const context = canvas.getContext("2d", { willReadFrequently: true })
  if (!context) {
    return null
  }
  const scaleX = region.outputWidth / region.width
  const scaleY = region.outputHeight / region.height
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = "high"
  context.drawImage(source, -region.x * scaleX, -region.y * scaleY, width * scaleX, height * scaleY)
  return context.getImageData(0, 0, canvas.width, canvas.height)
}
