import type { PixelImage } from "./scan"
import type { ScanRead } from "./scan-text"

export type ReaderImage = ImageBitmap | PixelImage

export type ReaderTask =
  | { kind: "warm" }
  | { kind: "pixels"; image: PixelImage }
  | { kind: "frame"; image: ReaderImage }
  | { kind: "photo"; image: Blob | ReaderImage }

export type ReaderRequest = ReaderTask & { id: number }

export type ReaderAnswer = { id: number; read: ScanRead | null } | { id: number; failed: true }

export interface QrReader {
  read: (task: ReaderTask, limitMs?: number) => Promise<ScanRead | null>
  cancel: () => void
  close: () => void
}

interface Waiting {
  resolve: (read: ScanRead | null) => void
  reject: (error: Error) => void
  limitMs: number | undefined
  timer?: ReturnType<typeof setTimeout>
}

export const PHOTO_LIMIT_MS = 12_000
export const LOAD_LIMIT_MS = 45_000

export class ReaderUnavailableError extends Error {
  override name = "ReaderUnavailableError"
}

function openWorker(): Worker {
  return new Worker(new URL("../../workers/qr-reader.ts", import.meta.url), { type: "module", name: "qr-reader" })
}

function transferOf(task: ReaderTask): Transferable[] {
  if (task.kind === "warm" || task.image instanceof Blob) {
    return []
  }
  return ["data" in task.image ? task.image.data.buffer : task.image]
}

export function createQrReader(open: () => Worker = openWorker): QrReader {
  const waiting = new Map<number, Waiting>()
  let held: ReaderRequest[] = []
  let worker: Worker | null = null
  let lastId = 0
  let loaded = false

  const take = (id: number) => {
    const entry = waiting.get(id)
    waiting.delete(id)
    clearTimeout(entry?.timer)
    return entry
  }

  const settleAll = (settle: (entry: Waiting) => void) => {
    for (const id of [...waiting.keys()]) {
      const entry = take(id)
      if (entry) {
        settle(entry)
      }
    }
  }

  const stop = (settle: (entry: Waiting) => void) => {
    worker?.terminate()
    worker = null
    held = []
    settleAll(settle)
  }

  const giveUp = () => stop((entry) => entry.resolve(null))
  const failToLoad = () => stop((entry) => entry.reject(new ReaderUnavailableError()))

  const watch = (id: number, expire: () => void, limitMs: number | undefined) => {
    const entry = waiting.get(id)
    if (entry) {
      clearTimeout(entry.timer)
      entry.timer = limitMs === undefined ? undefined : setTimeout(expire, limitMs)
    }
  }

  const send = (request: ReaderRequest) => {
    watch(request.id, giveUp, waiting.get(request.id)?.limitMs)
    try {
      worker?.postMessage(request, transferOf(request))
    } catch (cause) {
      take(request.id)?.reject(new ReaderUnavailableError("worker", { cause }))
    }
  }

  const start = () => {
    loaded = false
    const created = open()
    created.addEventListener("message", ({ data }: MessageEvent<ReaderAnswer>) => {
      loaded = true
      held.splice(0).forEach(send)
      const entry = take(data.id)
      if ("failed" in data) {
        entry?.reject(new Error("reader"))
      } else {
        entry?.resolve(data.read)
      }
    })
    created.addEventListener("error", (event) => {
      event.preventDefault()
      failToLoad()
    })
    return created
  }

  return {
    read: (task, limitMs) =>
      new Promise((resolve, reject) => {
        const request: ReaderRequest = { ...task, id: ++lastId }
        try {
          worker ??= start()
        } catch (cause) {
          reject(new ReaderUnavailableError("worker", { cause }))
          return
        }
        waiting.set(request.id, { resolve, reject, limitMs })
        if (loaded) {
          send(request)
        } else {
          watch(request.id, failToLoad, task.kind === "warm" ? undefined : LOAD_LIMIT_MS)
          held.push(request)
        }
      }),
    cancel: () => {
      if (!loaded) {
        held = held.filter(({ kind }) => kind === "warm")
        settleAll((entry) => entry.resolve(null))
      } else if (waiting.size > 0) {
        giveUp()
      }
    },
    close: giveUp,
  }
}
