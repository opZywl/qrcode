import jsQR from "jsqr"
import { decodeChunks, type ScanRead } from "./scan-text"

export interface PixelImage {
  data: Uint8ClampedArray
  width: number
  height: number
}

export interface ScanRegion {
  x: number
  y: number
  width: number
  height: number
  outputWidth: number
  outputHeight: number
}

export type ScanFileError = "type" | "size"

export type ImageScanResult = { status: "found"; read: ScanRead } | { status: "notFound" } | { status: "cancelled" }

export interface ImageScanOptions {
  width: number
  height: number
  render: (region: ScanRegion) => PixelImage
  isCancelled?: () => boolean
  now?: () => number
  pause?: () => Promise<void>
  limitMs?: number
}

export const MAX_SCAN_FILE_BYTES = 10 * 1024 * 1024
export const IMAGE_SCAN_LIMIT_MS = 6000
export const CAMERA_FRAME_SIZE = 960

export const PHOTO_SIZES = [1600, 960, 4096]
const WHOLE_SIZES = [1000, 600]
const CROP_FRACTIONS = [1 / 2, 1 / 3, 1 / 4, 1 / 6]
const CROP_OUTPUT_SIZE = 800
const MIN_CROP_SIDE = 160
const MAX_UPSCALE = 2

export function checkScanFile(file: { type: string; size: number }): ScanFileError | null {
  if (file.type && !file.type.startsWith("image/")) {
    return "type"
  }
  return file.size > MAX_SCAN_FILE_BYTES ? "size" : null
}

export function hasTransparency(data: Uint8ClampedArray): boolean {
  for (let index = 3; index < data.length; index += 4) {
    if (data[index] < 255) {
      return true
    }
  }
  return false
}

export function flattenOn(data: Uint8ClampedArray, base: 0 | 255): Uint8ClampedArray {
  const output = new Uint8ClampedArray(data.length)
  for (let index = 0; index < data.length; index += 4) {
    const alpha = data[index + 3] / 255
    const rest = base * (1 - alpha)
    output[index] = data[index] * alpha + rest
    output[index + 1] = data[index + 1] * alpha + rest
    output[index + 2] = data[index + 2] * alpha + rest
    output[index + 3] = 255
  }
  return output
}

function readOpaque(data: Uint8ClampedArray, width: number, height: number): ScanRead | null {
  const code = jsQR(data, width, height, { inversionAttempts: "attemptBoth" })
  return code ? decodeChunks(code.chunks, code.binaryData) : null
}

export function readPixels({ data, width, height }: PixelImage): ScanRead | null {
  if (!hasTransparency(data)) {
    return readOpaque(data, width, height)
  }
  return readOpaque(flattenOn(data, 255), width, height) ?? readOpaque(flattenOn(data, 0), width, height)
}

function scaledRegion(x: number, y: number, width: number, height: number, scale: number): ScanRegion {
  return {
    x,
    y,
    width,
    height,
    outputWidth: Math.max(1, Math.round(width * scale)),
    outputHeight: Math.max(1, Math.round(height * scale)),
  }
}

export function wholeRegion(width: number, height: number, scale: number): ScanRegion {
  return scaledRegion(0, 0, width, height, scale)
}

export function planPhotoRegions(width: number, height: number): ScanRegion[] {
  const largest = Math.max(width, height)
  const sides = new Set(PHOTO_SIZES.map((side) => Math.min(side, largest)))
  return [...sides].map((side) => wholeRegion(width, height, side / largest))
}

function tileStarts(length: number, tile: number): number[] {
  if (tile >= length) {
    return [0]
  }
  const steps = Math.ceil((length - tile) / (tile / 2))
  return Array.from({ length: steps + 1 }, (_, index) => Math.round(((length - tile) * index) / steps))
}

export function planImageRegions(width: number, height: number): ScanRegion[] {
  const largest = Math.max(width, height)
  const scales = new Set(WHOLE_SIZES.map((size) => Math.min(1, size / largest)))
  if (largest * MAX_UPSCALE <= CROP_OUTPUT_SIZE) {
    scales.add(MAX_UPSCALE)
  }
  const regions = [...scales].map((scale) => wholeRegion(width, height, scale))

  for (const fraction of CROP_FRACTIONS) {
    const side = Math.ceil(largest * fraction)
    if (side < MIN_CROP_SIDE) {
      break
    }
    const tileWidth = Math.min(side, width)
    const tileHeight = Math.min(side, height)
    const scale = Math.min(MAX_UPSCALE, CROP_OUTPUT_SIZE / side)
    const tiles = tileStarts(height, tileHeight).flatMap((y) =>
      tileStarts(width, tileWidth).map((x) => scaledRegion(x, y, tileWidth, tileHeight, scale)),
    )
    const distance = (tile: ScanRegion) => Math.hypot(tile.x + tileWidth / 2 - width / 2, tile.y + tileHeight / 2 - height / 2)
    regions.push(...tiles.sort((a, b) => distance(a) - distance(b)))
  }
  return regions
}

export function planCameraRegion(width: number, height: number, frame: number): ScanRegion {
  const largest = Math.max(width, height)
  if (frame % 2 === 0) {
    return wholeRegion(width, height, Math.min(1, CAMERA_FRAME_SIZE / largest))
  }
  const side = Math.min(width, height, Math.round(largest * 0.6))
  return scaledRegion(
    Math.round((width - side) / 2),
    Math.round((height - side) / 2),
    side,
    side,
    Math.min(1, CAMERA_FRAME_SIZE / side),
  )
}

export async function scanImage({
  width,
  height,
  render,
  isCancelled = () => false,
  now = () => performance.now(),
  pause = () => new Promise((resolve) => setTimeout(resolve, 0)),
  limitMs = IMAGE_SCAN_LIMIT_MS,
}: ImageScanOptions): Promise<ImageScanResult> {
  const deadline = now() + limitMs
  for (const region of planImageRegions(width, height)) {
    await pause()
    if (isCancelled()) {
      return { status: "cancelled" }
    }
    if (now() >= deadline) {
      break
    }
    const read = readPixels(render(region))
    if (read) {
      return { status: "found", read }
    }
  }
  return { status: "notFound" }
}

export interface ReadQueue {
  start: () => () => boolean
  cancel: () => void
}

export function createReadQueue(): ReadQueue {
  let current = 0
  return {
    start() {
      const ticket = ++current
      return () => ticket !== current
    },
    cancel() {
      current++
    },
  }
}
