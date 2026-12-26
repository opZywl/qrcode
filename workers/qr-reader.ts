import type { ReaderAnswer, ReaderImage, ReaderRequest } from "@/lib/qr/reader"
import { createRegionCanvas, regionPixels } from "@/lib/qr/render-region"
import { planPhotoRegions, readPixels, scanImage, wholeRegion, type PixelImage, type ScanRegion } from "@/lib/qr/scan"
import type { ScanRead } from "@/lib/qr/scan-text"

type Zxing = typeof import("@/lib/qr/zxing")

let loading: Promise<Zxing | null> | null = null
let queue: Promise<void> = Promise.resolve()

function zxing(): Promise<Zxing | null> {
  loading ??= import("@/lib/qr/zxing")
    .then(async (module) => {
      await module.loadZxing({ url: new URL("zxing-wasm/reader/zxing_reader.wasm", import.meta.url).href })
      return module
    })
    .catch(() => null)
  return loading
}

function readerFor(image: ImageBitmap) {
  const canvas = createRegionCanvas()
  return (region: ScanRegion): PixelImage => regionPixels(canvas, image, image.width, image.height, region)
}

async function readFrame(image: ReaderImage): Promise<ScanRead | null> {
  const pixels = "data" in image ? image : readerFor(image)(wholeRegion(image.width, image.height, 1))
  const engine = await zxing()
  return engine ? engine.readWithZxing(pixels) : readPixels(pixels)
}

async function readPhoto(image: ReaderImage): Promise<ScanRead | null> {
  if ("data" in image) {
    return (await (await zxing())?.readWithZxing(image, true)) ?? readPixels(image)
  }
  const { width, height } = image
  const render = readerFor(image)
  const engine = await zxing()
  if (engine) {
    for (const region of planPhotoRegions(width, height)) {
      const read = await engine.readWithZxing(render(region), true)
      if (read) {
        return read
      }
    }
  }
  const result = await scanImage({ width, height, render })
  return result.status === "found" ? result.read : null
}

async function withImage(image: ReaderImage, read: (image: ReaderImage) => Promise<ScanRead | null>): Promise<ScanRead | null> {
  try {
    return await read(image)
  } finally {
    if ("close" in image) {
      image.close()
    }
  }
}

async function answer(request: ReaderRequest): Promise<ScanRead | null> {
  switch (request.kind) {
    case "warm":
      await zxing()
      return null
    case "pixels":
      return readPixels(request.image)
    case "frame":
      return withImage(request.image, readFrame)
    case "photo":
      return withImage(request.image instanceof Blob ? await createImageBitmap(request.image) : request.image, readPhoto)
  }
}

async function handle(request: ReaderRequest) {
  let reply: ReaderAnswer
  try {
    reply = { id: request.id, read: await answer(request) }
  } catch {
    reply = { id: request.id, failed: true }
  }
  self.postMessage(reply)
}

self.addEventListener("message", ({ data }: MessageEvent<ReaderRequest>) => {
  queue = queue.then(() => handle(data))
})
