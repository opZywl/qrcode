"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { PHOTO_LIMIT_MS, ReaderUnavailableError, type QrReader, type ReaderImage } from "@/lib/qr/reader"
import { createRegionCanvas, HAS_OFFSCREEN_CANVAS, PHOTO_SIDE_LIMIT, regionImage } from "@/lib/qr/render-region"
import { checkScanFile, createReadQueue, wholeRegion, type ScanFileError } from "@/lib/qr/scan"
import type { ScanRead } from "@/lib/qr/scan-text"

export type ImageState =
  | { status: "idle" }
  | { status: "reading"; url: string }
  | { status: "found"; url: string; read: ScanRead }
  | { status: "notFound"; url: string }
  | { status: "failed"; reason: ScanFileError | "open" | "reader" }

const FALLBACK_SIDE = 1000

const endsSearch = (state: ImageState) => state.status === "found" || (state.status === "failed" && state.reason === "reader")

async function drawnPhoto(url: string): Promise<ReaderImage> {
  const image = new Image()
  image.src = url
  await image.decode()
  const width = image.naturalWidth || FALLBACK_SIDE
  const height = image.naturalHeight || FALLBACK_SIDE
  const scale = Math.min(1, PHOTO_SIDE_LIMIT / Math.max(width, height))
  return regionImage(createRegionCanvas(), image, width, height, wholeRegion(width, height, scale))
}

export function useImageReader(aberto: boolean, reader: QrReader, onRead: (read: ScanRead) => void) {
  const [state, setState] = useState<ImageState>({ status: "idle" })
  const [queue] = useState(createReadQueue)
  const urlRef = useRef<string | null>(null)

  const releaseUrl = useCallback(() => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current)
      urlRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!aberto) {
      return
    }
    return () => {
      queue.cancel()
      reader.cancel()
    }
  }, [aberto, queue, reader])

  useEffect(() => releaseUrl, [releaseUrl])

  const reset = useCallback(() => {
    queue.cancel()
    reader.cancel()
    releaseUrl()
    setState({ status: "idle" })
  }, [queue, reader, releaseUrl])

  const readOne = useCallback(
    async (file: File, isCancelled: () => boolean): Promise<ImageState | null> => {
      releaseUrl()
      const problem = checkScanFile(file)
      if (problem) {
        return { status: "failed", reason: problem }
      }

      const url = URL.createObjectURL(file)
      urlRef.current = url
      setState({ status: "reading", url })

      try {
        const readDrawn = async () => reader.read({ kind: "photo", image: await drawnPhoto(url) }, PHOTO_LIMIT_MS)
        const readWhole = () =>
          reader.read({ kind: "photo", image: file }, PHOTO_LIMIT_MS).catch((error: unknown) => {
            if (error instanceof ReaderUnavailableError) {
              throw error
            }
            return readDrawn()
          })
        const read = await (HAS_OFFSCREEN_CANVAS ? readWhole() : readDrawn())
        if (isCancelled()) {
          return null
        }
        return read ? { status: "found", url, read } : { status: "notFound", url }
      } catch (error) {
        if (isCancelled()) {
          return null
        }
        releaseUrl()
        return { status: "failed", reason: error instanceof ReaderUnavailableError ? "reader" : "open" }
      }
    },
    [reader, releaseUrl],
  )

  const readFiles = useCallback(
    async (files: File[]) => {
      const isCancelled = queue.start()
      reader.cancel()
      const results: ImageState[] = []
      for (const file of files) {
        const result = await readOne(file, isCancelled)
        if (!result) {
          return
        }
        results.push(result)
        if (endsSearch(result)) {
          break
        }
      }
      const shown = results.find(endsSearch) ?? results.find(({ status }) => status === "failed") ?? results.at(-1)
      if (shown) {
        setState(shown)
      }
      if (shown?.status === "found") {
        onRead(shown.read)
      }
    },
    [onRead, queue, readOne, reader],
  )

  return { state, readFiles, reset }
}
