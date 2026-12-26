import { luma, type PhotoTone } from "./color"
import type { SceneImage } from "./scene"

export interface LoadedSceneImage extends SceneImage {
  tone: PhotoTone
}

export type SceneImageState = { status: "loading" } | { status: "failed" } | { status: "ready"; image: LoadedSceneImage }

const LOADING: SceneImageState = { status: "loading" }
const FAILED: SceneImageState = { status: "failed" }
const CACHE_LIMIT = 200
const TONE_SIDE = 256
const IGNORED_SHARE = 0.02

const states = new Map<string, SceneImageState>()
const listeners = new Set<() => void>()

export function toneFromPixels(data: Uint8ClampedArray): PhotoTone {
  const counts = new Uint32Array(256)
  let total = 0
  for (let index = 0; index < data.length; index += 4) {
    if (data[index + 3] >= 128) {
      counts[Math.round(luma({ r: data[index], g: data[index + 1], b: data[index + 2] }))] += 1
      total += 1
    }
  }
  if (total === 0) {
    return { darkest: 255, lightest: 0 }
  }
  const ignored = Math.floor(total * IGNORED_SHARE)
  const firstBeyond = (start: number, step: number) => {
    let level = start
    for (let seen = counts[level]; seen <= ignored; seen += counts[level]) {
      level += step
    }
    return level
  }
  return { darkest: firstBeyond(0, 1), lightest: firstBeyond(255, -1) }
}

export async function decodeImage(href: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.decoding = "async"
  image.src = href
  await image.decode()
  return image
}

function measureTone(image: HTMLImageElement): PhotoTone {
  const canvas = document.createElement("canvas")
  canvas.width = TONE_SIDE
  canvas.height = TONE_SIDE
  const context = canvas.getContext("2d", { willReadFrequently: true })
  if (!context) {
    return { darkest: 0, lightest: 255 }
  }
  context.drawImage(image, 0, 0, TONE_SIDE, TONE_SIDE)
  return toneFromPixels(context.getImageData(0, 0, TONE_SIDE, TONE_SIDE).data)
}

function publish(href: string, state: SceneImageState) {
  states.set(href, state)
  listeners.forEach((listener) => listener())
}

export function peekSceneImage(href: string): SceneImageState {
  return states.get(href) ?? LOADING
}

export function subscribeSceneImages(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export async function loadSceneImage(href: string): Promise<void> {
  if (states.has(href)) {
    return
  }
  if (states.size >= CACHE_LIMIT) {
    const oldest = states.keys().next().value
    if (oldest !== undefined) {
      states.delete(oldest)
    }
  }
  states.set(href, LOADING)
  try {
    const image = await decodeImage(href)
    publish(href, {
      status: "ready",
      image: { href, width: image.naturalWidth || 1, height: image.naturalHeight || 1, tone: measureTone(image) },
    })
  } catch {
    publish(href, FAILED)
  }
}
