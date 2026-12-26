import { formatPhone, isBrazilianMobile, readPhone } from "./phone"
import type { PixTipoChave } from "./types"

export type PixKeyType = "cpf" | "cnpj" | "phone" | "email" | "evp"

export interface PixKey {
  type: PixKeyType
  value: string
}

export interface PixInput {
  key: string
  keyType?: PixTipoChave
  name: string
  city: string
  amount?: string
  description?: string
  txid?: string
}

export type PixKeyError =
  | "pixKeyRequired"
  | "pixKeyInvalid"
  | "pixKeyAmbiguous"
  | "pixCpfInvalid"
  | "pixCnpjInvalid"
  | "pixPhoneInvalid"
  | "pixEmailInvalid"
  | "pixEvpInvalid"

export type PixError = PixKeyError | "pixNameRequired" | "pixCityRequired" | "pixAmountInvalid"

export type PixKeyReading = { ok: true; key: PixKey } | { ok: false; error: PixKeyError }

export type PixResult = { ok: true; payload: string; key: PixKey } | { ok: false; error: PixError }

export const PIX_NAME_MAX = 25
export const PIX_CITY_MAX = 15

const GUI = "br.gov.bcb.pix"
const EVP_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const EMAIL_RE = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z0-9-]{2,63}$/
const EMAIL_MAX = 77
const CPF_MASK_RE = /^\d{3}\.\d{3}\.\d{3}-\d{2}$/
const PHONE_MASK_RE = /[()]|^\d{2}[\s.-]+\d{5}[\s.-]?\d{4}$/
const SHORTEST_KEY = 11
const ACCOUNT_MAX = 99

const LETTER_EQUIVALENTS: Record<string, string> = {
  Ł: "L",
  ł: "l",
  Ø: "O",
  ø: "o",
  Đ: "D",
  đ: "d",
  Ð: "D",
  ð: "d",
  Þ: "Th",
  þ: "th",
  Æ: "AE",
  æ: "ae",
  Œ: "OE",
  œ: "oe",
  ß: "ss",
  ẞ: "SS",
  Ħ: "H",
  ħ: "h",
  ı: "i",
  ĸ: "k",
  Ŋ: "N",
  ŋ: "n",
  ª: "a",
  º: "o",
  "‘": "'",
  "’": "'",
  "“": '"',
  "”": '"',
  "–": "-",
  "—": "-",
  "…": "...",
}

function tlv(id: string, value: string): string {
  return `${id}${value.length.toString().padStart(2, "0")}${value}`
}

export function crc16(payload: string): string {
  let crc = 0xffff
  for (const byte of new TextEncoder().encode(payload)) {
    crc ^= byte << 8
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0")
}

export function toPixText(value: string, max = Number.POSITIVE_INFINITY): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\x20-\x7E]/g, (letter) => LETTER_EQUIVALENTS[letter] ?? (/\s/.test(letter) ? " " : ""))
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max)
    .trim()
}

function allSame(value: string): boolean {
  return /^(.)\1+$/.test(value)
}

export function isValidCpf(digits: string): boolean {
  if (!/^\d{11}$/.test(digits) || allSame(digits)) {
    return false
  }
  const calc = (length: number) => {
    let sum = 0
    for (let i = 0; i < length; i++) {
      sum += Number(digits[i]) * (length + 1 - i)
    }
    const rest = (sum * 10) % 11
    return rest === 10 ? 0 : rest
  }
  return calc(9) === Number(digits[9]) && calc(10) === Number(digits[10])
}

export function isValidCnpj(value: string): boolean {
  if (!/^[A-Z0-9]{12}\d{2}$/.test(value) || allSame(value)) {
    return false
  }
  const calc = (length: number) => {
    let sum = 0
    for (let i = 0; i < length; i++) {
      sum += (value.charCodeAt(i) - 48) * (((length - 1 - i) % 8) + 2)
    }
    const rest = sum % 11
    return rest < 2 ? 0 : 11 - rest
  }
  return calc(12) === Number(value[12]) && calc(13) === Number(value[13])
}

function readCpf(value: string): PixKey | null {
  const digits = value.replace(/\D/g, "")
  return /^[\d\s.-]+$/.test(value) && isValidCpf(digits) ? { type: "cpf", value: digits } : null
}

function readCnpj(value: string): PixKey | null {
  const characters = value.replace(/[\s./-]/g, "").toUpperCase()
  return isValidCnpj(characters) ? { type: "cnpj", value: characters } : null
}

function readMobile(value: string): PixKey | null {
  const phone = readPhone(value)
  return phone.ok && phone.value.startsWith("+55") && isBrazilianMobile(phone.value.slice(3))
    ? { type: "phone", value: phone.value }
    : null
}

function readEmail(value: string): PixKey | null {
  const email = value.toLowerCase()
  return email.length <= EMAIL_MAX && EMAIL_RE.test(email) ? { type: "email", value: email } : null
}

function readEvp(value: string): PixKey | null {
  return EVP_RE.test(value) ? { type: "evp", value: value.toLowerCase() } : null
}

const READERS: Record<PixKeyType, { read: (value: string) => PixKey | null; error: PixKeyError }> = {
  cpf: { read: readCpf, error: "pixCpfInvalid" },
  cnpj: { read: readCnpj, error: "pixCnpjInvalid" },
  phone: { read: readMobile, error: "pixPhoneInvalid" },
  email: { read: readEmail, error: "pixEmailInvalid" },
  evp: { read: readEvp, error: "pixEvpInvalid" },
}

export function readPixKey(raw: string, choice: PixTipoChave = "auto"): PixKeyReading {
  const value = raw.trim()
  if (!value) {
    return { ok: false, error: "pixKeyRequired" }
  }

  if (choice !== "auto") {
    const key = READERS[choice].read(value)
    return key ? { ok: true, key } : { ok: false, error: READERS[choice].error }
  }

  if (value.includes("@")) {
    const email = readEmail(value)
    return email ? { ok: true, key: email } : { ok: false, error: "pixEmailInvalid" }
  }

  const cpf = readCpf(value)
  const phone = readMobile(value)
  if (cpf && phone && !CPF_MASK_RE.test(value) && !PHONE_MASK_RE.test(value)) {
    return { ok: false, error: "pixKeyAmbiguous" }
  }

  const key = phone && !CPF_MASK_RE.test(value) ? phone : (cpf ?? readCnpj(value) ?? readEvp(value))
  return key ? { ok: true, key } : { ok: false, error: "pixKeyInvalid" }
}

export function detectPixKey(raw: string, choice: PixTipoChave = "auto"): PixKey | null {
  const reading = readPixKey(raw, choice)
  return reading.ok ? reading.key : null
}

export function formatPixKey(key: PixKey): string {
  switch (key.type) {
    case "cpf":
      return key.value.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4")
    case "cnpj":
      return key.value.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, "$1.$2.$3/$4-$5")
    case "phone":
      return formatPhone(key.value)
    case "email":
    case "evp":
      return key.value
  }
}

export function pixDescriptionLimit(key: PixKey | null): number {
  const keyLength = key ? key.value.length : SHORTEST_KEY
  return Math.max(0, ACCOUNT_MAX - tlv("00", GUI).length - (keyLength + 4) - 4)
}

export function parsePixAmount(raw: string): string | null {
  const value = raw.trim().replace(/\s/g, "").replace(/^R\$/i, "")
  if (!value) {
    return null
  }

  let normalized = value
  if (normalized.includes(",") && normalized.includes(".")) {
    normalized = normalized.replace(/\./g, "").replace(",", ".")
  } else if (normalized.includes(",")) {
    normalized = normalized.replace(",", ".")
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null
  }

  const amount = Number(normalized)
  if (!Number.isFinite(amount) || amount <= 0) {
    return null
  }

  const formatted = amount.toFixed(2)
  return formatted.length <= 13 ? formatted : null
}

export function buildPixPayload(input: PixInput): PixResult {
  const reading = readPixKey(input.key, input.keyType)
  if (!reading.ok) {
    return reading
  }
  const { key } = reading

  const name = toPixText(input.name, PIX_NAME_MAX)
  if (!name) {
    return { ok: false, error: "pixNameRequired" }
  }

  const city = toPixText(input.city, PIX_CITY_MAX)
  if (!city) {
    return { ok: false, error: "pixCityRequired" }
  }

  let amount: string | null = null
  if (input.amount && input.amount.trim()) {
    amount = parsePixAmount(input.amount)
    if (!amount) {
      return { ok: false, error: "pixAmountInvalid" }
    }
  }

  const description = toPixText(input.description ?? "", pixDescriptionLimit(key))
  const merchantAccount = tlv("00", GUI) + tlv("01", key.value) + (description ? tlv("02", description) : "")

  const txid = toPixText(input.txid ?? "").replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***"

  const body =
    tlv("00", "01") +
    tlv("26", merchantAccount) +
    tlv("52", "0000") +
    tlv("53", "986") +
    (amount ? tlv("54", amount) : "") +
    tlv("58", "BR") +
    tlv("59", name) +
    tlv("60", city) +
    tlv("62", tlv("05", txid)) +
    "6304"

  return { ok: true, payload: body + crc16(body), key }
}
