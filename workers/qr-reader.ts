import { createEngine } from "@/lib/qr/engine"
import type { ReaderAnswer, ReaderImage, ReaderRequest } from "@/lib/qr/reader"
import { createRegionCanvas, regionPixels } from "@/lib/qr/render-region"
import { planPhotoRegions, readPixels, scanImage, wholeRegion, type PixelImage, type ScanRegion } from "@/lib/qr/scan"
import type { ScanRead } from "@/lib/qr/scan-text"

const FIRST_WAIT_MS = 1000
const LAST_WAIT_MS = 3000
const READY: ReaderAnswer = { id: 0, read: null }

const zxing = createEngine(async () => {
  const [engine, wasm] = await Promise.all([import("@/lib/qr/zxing"), fetch(new URL("zxing-wasm/reader/zxing_reader.wasm", import.meta.url))])
  if (!wasm.ok) {
    throw new Error("wasm")
  }
  await engine.loadZxing(await wasm.arrayBuffer())
  return engine
})

type Zxing = NonNullable<ReturnType<typeof zxing.peek>>

let queue: Promise<void> = Promise.resolve()

function readerFor(image: ImageBitmap) {
  const canvas = createRegionCanvas()
  return (region: ScanRegion): PixelImage => regionPixels(canvas, image, image.width, image.height, region)
}

async function readFrame(image: ReaderImage): Promise<ScanRead | null> {
  const pixels = "data" in image ? image : readerFor(image)(wholeRegion(image.width, image.height, 1))
  void zxing.load()
  const engine = zxing.peek()
  return engine ? engine.readWithZxing(pixels) : readPixels(pixels)
}

async function readWithEngine(engine: Zxing, image: ReaderImage): Promise<ScanRead | null> {
  if ("data" in image) {
    return engine.readWithZxing(image, true)
  }
  const render = readerFor(image)
  for (const region of planPhotoRegions(image.width, image.height)) {
    const read = await engine.readWithZxing(render(region), true)
    if (read) {
      return read
    }
  }
  return null
}

async function readWithoutEngine(image: ReaderImage): Promise<ScanRead | null> {
  if ("data" in image) {
    return readPixels(image)
  }
  const result = await scanImage({ width: image.width, height: image.height, render: readerFor(image) })
  return result.status === "found" ? result.read : null
}

async function readPhoto(image: ReaderImage): Promise<ScanRead | null> {
  const engine = await zxing.within(FIRST_WAIT_MS)
  const read = (engine && (await readWithEngine(engine, image))) ?? (await readWithoutEngine(image))
  if (read || engine) {
    return read
  }
  const late = await zxing.within(LAST_WAIT_MS)
  return late && readWithEngine(late, image)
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
      void zxing.load()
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
self.postMessage(READY)
