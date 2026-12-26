"use client"

import { useEffect, useState } from "react"
import { createQrReader, type QrReader } from "@/lib/qr/reader"

export function useQrReader(): QrReader {
  const [reader] = useState(() => createQrReader())

  useEffect(() => {
    reader.read({ kind: "warm" }).catch(() => undefined)
    return () => reader.close()
  }, [reader])

  return reader
}
