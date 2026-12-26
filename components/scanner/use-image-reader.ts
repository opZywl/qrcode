"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { checkScanFile, createReadQueue, scanImage, type ScanFileError } from "@/lib/qr/scan"
import type { ScanRead } from "@/lib/qr/scan-text"
import { renderRegion } from "./render-region"

export type ImageState =
  | { status: "idle" }
  | { status: "reading"; url: string }
  | { status: "found"; url: string; read: ScanRead }
  | { status: "notFound"; url: string }
  | { status: "failed"; reason: ScanFileError | "open" }

const FALLBACK_SIDE = 1000

export function useImageReader(aberto: boolean, onRead: (read: ScanRead) => void) {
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
    return () => queue.cancel()
  }, [aberto, queue])

  useEffect(() => releaseUrl, [releaseUrl])

  const reset = useCallback(() => {
    queue.cancel()
    releaseUrl()
    setState({ status: "idle" })
  }, [queue, releaseUrl])

  const readFile = useCallback(
    async (file: File) => {
      const isCancelled = queue.start()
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
        const image = new Image()
        image.src = url
        await image.decode()
        if (isCancelled()) {
          return
        }
        const width = image.naturalWidth || FALLBACK_SIDE
        const height = image.naturalHeight || FALLBACK_SIDE
        const canvas = document.createElement("canvas")
        const result = await scanImage({
          width,
          height,
          isCancelled,
          render: (region) => renderRegion(canvas, image, width, height, region),
        })
        if (isCancelled() || result.status === "cancelled") {
          return
        }
        if (result.status === "found") {
          setState({ status: "found", url, read: result.read })
          onRead(result.read)
        } else {
          setState({ status: "notFound", url })
        }
      } catch {
        if (!isCancelled()) {
          releaseUrl()
          setState({ status: "failed", reason: "open" })
        }
      }
    },
    [onRead, queue, releaseUrl],
  )

  return { state, readFile, reset }
}
