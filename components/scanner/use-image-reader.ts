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

  const readFile = useCallback(
    async (file: File) => {
      const isCancelled = queue.start()
      reader.cancel()
      releaseUrl()
      const problem = checkScanFile(file)
      if (problem) {
        setState({ status: "failed", reason: problem })
        return
      }

      const url = URL.createObjectURL(file)
      urlRef.current = url
      setState({ status: "reading", url })

      try {
        const readDrawn = async () => reader.read({ kind: "photo", image: await drawnPhoto(url) }, PHOTO_LIMIT_MS)
        const read = await (HAS_OFFSCREEN_CANVAS ? reader.read({ kind: "photo", image: file }, PHOTO_LIMIT_MS).catch(readDrawn) : readDrawn())
        if (isCancelled()) {
          return
        }
        if (read) {
          setState({ status: "found", url, read })
          onRead(read)
        } else {
          setState({ status: "notFound", url })
        }
      } catch (error) {
        if (!isCancelled()) {
          releaseUrl()
          setState({ status: "failed", reason: error instanceof ReaderUnavailableError ? "reader" : "open" })
        }
      }
    },
    [onRead, queue, reader, releaseUrl],
  )

  return { state, readFile, reset }
}
