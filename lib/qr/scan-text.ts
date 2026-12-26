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

const KANA_RE = /[\u3041-\u3096\u30A1-\u30FA]|[\uFF66-\uFF9F]{3}/
const KANJI_BYTES_RE = /(?!(..)\1\1)(?:[\x88-\x9F][\x40-\xFC]){3}/
const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/

export function isLegible(text: string): boolean {
  return !CONTROL_RE.test(text)
}

function decodeStrict(encoding: string, bytes: ArrayLike<number>): string | null {
  try {
    return new TextDecoder(encoding, { fatal: true }).decode(Uint8Array.from(bytes))
  } catch {
    return null
  }
}

export function decodeUtf8(bytes: ArrayLike<number>): string | null {
  return decodeStrict("utf-8", bytes)
}

export function decodeJapanese(bytes: ArrayLike<number>): string | null {
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join("")
  const text = /[\x81-\x9F]/.test(binary) ? decodeStrict("shift_jis", bytes) : null
  return text !== null && (KANA_RE.test(text) || KANJI_BYTES_RE.test(binary)) ? text : null
}

export function decodeBytes(bytes: ArrayLike<number>): { text: string; legible: boolean } {
  const utf8 = decodeUtf8(bytes)
  if (utf8 !== null) {
    return { text: utf8, legible: true }
  }
  const text = decodeJapanese(bytes) ?? new TextDecoder("windows-1252").decode(Uint8Array.from(bytes))
  return { text, legible: isLegible(text) }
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
