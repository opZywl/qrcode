export interface ScanRead {
  text: string
  legible: boolean
  bytes: number
}

export interface ScanChunk {
  type: string
  text?: string
  bytes?: number[]
}

const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/

export function decodeBytes(bytes: readonly number[]): { text: string; legible: boolean } {
  const data = Uint8Array.from(bytes)
  try {
    return { text: new TextDecoder("utf-8", { fatal: true }).decode(data), legible: true }
  } catch {
    const text = new TextDecoder("windows-1252").decode(data)
    return { text, legible: !CONTROL_RE.test(text) }
  }
}

export function decodeChunks(chunks: readonly ScanChunk[], binaryData: readonly number[]): ScanRead | null {
  if (binaryData.length === 0) {
    return null
  }
  if (!chunks.some((chunk) => chunk.type === "kanji")) {
    return { ...decodeBytes(binaryData), bytes: binaryData.length }
  }

  let text = ""
  let legible = true
  for (const chunk of chunks) {
    if (chunk.type === "byte" && chunk.bytes) {
      const part = decodeBytes(chunk.bytes)
      text += part.text
      legible &&= part.legible
    } else {
      text += chunk.text ?? ""
    }
  }
  return { text, legible, bytes: binaryData.length }
}
