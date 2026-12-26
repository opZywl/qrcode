import { crc16 } from "./pix"
import { readAppPageParams } from "./stores"
import type { TipoConteudoQR } from "./types"

export interface ScannedDate {
  date: Date
  allDay: boolean
  timeZone: string | null
}

export type ScannedContent =
  | { kind: "text" }
  | { kind: "link"; tipo: TipoConteudoQR }
  | { kind: "wifi"; ssid: string; security: string; password: string; hidden: boolean }
  | { kind: "whatsapp"; number: string; message: string }
  | { kind: "phone"; number: string }
  | { kind: "sms"; number: string; message: string }
  | { kind: "email"; to: string; subject: string; body: string }
  | { kind: "geo"; latitude: number; longitude: number; place: string }
  | {
      kind: "vcard"
      name: string
      organization: string
      role: string
      phones: string[]
      emails: string[]
      websites: string[]
      address: string
    }
  | {
      kind: "vevent"
      summary: string
      start: ScannedDate | null
      end: ScannedDate | null
      location: string
      description: string
    }
  | { kind: "pix"; valid: false }
  | { kind: "pix"; valid: true; name: string; city: string; amount: number | null; key: string; description: string }
  | { kind: "appstore"; name: string; ios: string; android: string }
  | { kind: "menu"; name: string }
  | { kind: "cupom"; code: string }

export interface TextRange {
  start: number
  end: number
}

interface EscapedField {
  key: string
  value: string
  range: TextRange
}

const PIX_GUI = "br.gov.bcb.pix"
const MENU_RE = /^(?:RESTAURANTE|RESTAURANT): ([^\n]+)(?:\n|$)/
const COUPON_RE = /^(?:CUPOM|COUPON|CUPÓN): ([^\n]+)\n(?:TIPO|TYPE): /
const APP_RE = /^APP:([^|]*)\|iOS:([^|]*)\|Android:([^|]*)$/i
const PROPERTY_RE = /^(?:[A-Za-z0-9-]+\.)?([A-Za-z-]+)((?:;[^:;]*)*):([\s\S]*)$/
const DATE_RE = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/

export function openableUrl(text: string): URL | null {
  const value = text.trim()
  if (!/^https?:\/\/[^\s]+$/i.test(value)) {
    return null
  }
  try {
    const url = new URL(value)
    const host = url.hostname.toLowerCase()
    if (!host || host === "http" || host === "https" || url.username || url.password) {
      return null
    }
    return url
  } catch {
    return null
  }
}

function hostIs(host: string, ...domains: string[]): boolean {
  return domains.some((domain) => host === domain || host.endsWith(`.${domain}`))
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function queryValue(query: string, name: string): string {
  for (const part of query.split("&")) {
    const [key, ...rest] = part.split("=")
    if (key.toLowerCase() === name) {
      return safeDecode(rest.join("="))
    }
  }
  return ""
}

function splitEscaped(text: string, from: number): EscapedField[] {
  const fields: EscapedField[] = []
  let start = from
  for (let index = from; index <= text.length; index++) {
    if (text[index] === "\\") {
      index++
      continue
    }
    if (index < text.length && text[index] !== ";") {
      continue
    }
    const colon = text.indexOf(":", start)
    if (colon > start && colon < index) {
      const range = { start: colon + 1, end: index }
      const raw = text.slice(range.start, range.end)
      const quoted = /^"(?:[^\\]|\\[\s\S])*"$/.test(raw) && raw.length > 1
      fields.push({
        key: text.slice(start, colon).trim().toUpperCase(),
        value: (quoted ? raw.slice(1, -1) : raw).replace(/\\([\s\S])/g, "$1"),
        range,
      })
    }
    start = index + 1
  }
  return fields
}

function fieldValue(fields: EscapedField[], key: string): string {
  return fields.find((field) => field.key === key)?.value ?? ""
}

function fieldValues(fields: EscapedField[], key: string): string[] {
  return fields.filter((field) => field.key === key && field.value.trim()).map((field) => field.value.trim())
}

function parseWifi(text: string): ScannedContent {
  const fields = splitEscaped(text, "WIFI:".length)
  const password = fieldValue(fields, "P")
  return {
    kind: "wifi",
    ssid: fieldValue(fields, "S"),
    security: fieldValue(fields, "T").trim() || (password ? "WPA" : "nopass"),
    password,
    hidden: fieldValue(fields, "H").toLowerCase() === "true",
  }
}

function quotedPrintable(value: string, charset: string): string {
  const bytes: number[] = []
  const encoder = new TextEncoder()
  const clean = value.replace(/=\n/g, "")
  for (let index = 0; index < clean.length; index++) {
    const hex = clean[index] === "=" ? clean.slice(index + 1, index + 3) : ""
    if (/^[0-9a-f]{2}$/i.test(hex)) {
      bytes.push(parseInt(hex, 16))
      index += 2
    } else {
      bytes.push(...encoder.encode(clean[index]))
    }
  }
  try {
    return new TextDecoder(charset || "utf-8").decode(Uint8Array.from(bytes))
  } catch {
    return new TextDecoder().decode(Uint8Array.from(bytes))
  }
}

interface CardProperty {
  name: string
  params: string[]
  value: string
}

function parseProperties(text: string): CardProperty[] {
  const unfolded = text.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "")
  const lines: string[] = []
  for (const line of unfolded.split("\n")) {
    const previous = lines[lines.length - 1]
    if (previous !== undefined && previous.endsWith("=") && /QUOTED-PRINTABLE/i.test(previous.split(":")[0])) {
      lines[lines.length - 1] = `${previous}\n${line}`
    } else {
      lines.push(line)
    }
  }

  return lines.flatMap((line) => {
    const match = PROPERTY_RE.exec(line)
    if (!match) {
      return []
    }
    const params = match[2].split(";").filter(Boolean)
    const encoded = params.some((param) => /QUOTED-PRINTABLE/i.test(param))
    const charset = params.find((param) => /^CHARSET=/i.test(param))?.slice(8) ?? ""
    return [{ name: match[1].toUpperCase(), params, value: encoded ? quotedPrintable(match[3], charset) : match[3] }]
  })
}

function unescapeText(value: string): string {
  return value.replace(/\\([\s\S])/g, (_, char: string) => (char === "n" || char === "N" ? "\n" : char)).trim()
}

function components(value: string): string[] {
  return (value.match(/(?:\\[\s\S]|[^\\;])*(?:;|$)/g) ?? []).map((part) => unescapeText(part.replace(/;$/, "")))
}

function parseVCard(text: string): ScannedContent {
  const properties = parseProperties(text)
  const all = (name: string) => properties.filter((property) => property.name === name && property.value.trim())
  const first = (name: string) => all(name)[0]?.value ?? ""
  const [lastName = "", firstName = "", middleName = ""] = components(first("N"))
  return {
    kind: "vcard",
    name: unescapeText(first("FN")) || [firstName, middleName, lastName].filter(Boolean).join(" "),
    organization: components(first("ORG")).filter(Boolean).join(", "),
    role: unescapeText(first("TITLE")),
    phones: all("TEL").map((property) => unescapeText(property.value).replace(/^tel:/i, "")),
    emails: all("EMAIL").map((property) => unescapeText(property.value).replace(/^mailto:/i, "")),
    websites: all("URL").map((property) => unescapeText(property.value)),
    address: components(first("ADR")).filter(Boolean).join(", "),
  }
}

function parseMeCard(text: string): ScannedContent {
  const fields = splitEscaped(text, "MECARD:".length)
  return {
    kind: "vcard",
    name: fieldValue(fields, "N").split(",").map((part) => part.trim()).filter(Boolean).reverse().join(" "),
    organization: fieldValue(fields, "ORG"),
    role: fieldValue(fields, "TITLE"),
    phones: fieldValues(fields, "TEL"),
    emails: fieldValues(fields, "EMAIL"),
    websites: fieldValues(fields, "URL"),
    address: fieldValue(fields, "ADR").split(",").map((part) => part.trim()).filter(Boolean).join(", "),
  }
}

function parseDate(property: CardProperty | undefined): ScannedDate | null {
  const match = property && DATE_RE.exec(property.value.trim())
  if (!match) {
    return null
  }
  const [year, month, day, hours, minutes, seconds] = match.slice(1, 7).map((part) => Number(part ?? 0))
  if (month < 1 || month > 12 || day < 1 || day > 31 || hours > 23 || minutes > 59) {
    return null
  }
  const utc = !!match[7]
  const timeZone = property.params.find((param) => /^TZID=/i.test(param))?.slice(5).replace(/^"|"$/g, "") || null
  return {
    date: utc
      ? new Date(Date.UTC(year, month - 1, day, hours, minutes, seconds))
      : new Date(year, month - 1, day, hours, minutes, seconds),
    allDay: match[4] === undefined,
    timeZone: utc ? null : timeZone,
  }
}

function inclusiveEnd(end: ScannedDate | null, start: ScannedDate | null): ScannedDate | null {
  if (!end?.allDay) {
    return end
  }
  const date = new Date(end.date)
  date.setDate(date.getDate() - 1)
  return start && date <= start.date ? null : { ...end, date }
}

function parseEvent(text: string): ScannedContent {
  const properties = parseProperties(text.slice(text.search(/BEGIN:VEVENT/i)))
  const find = (name: string) => properties.find((property) => property.name === name)
  const value = (name: string) => unescapeText(find(name)?.value ?? "")
  const start = parseDate(find("DTSTART"))
  return {
    kind: "vevent",
    summary: value("SUMMARY"),
    start,
    end: inclusiveEnd(parseDate(find("DTEND")), start),
    location: value("LOCATION"),
    description: value("DESCRIPTION"),
  }
}

function parseMail(text: string): ScannedContent {
  const [to, ...rest] = text.slice("mailto:".length).split("?")
  const query = rest.join("?")
  return {
    kind: "email",
    to: safeDecode(to) || queryValue(query, "to"),
    subject: queryValue(query, "subject"),
    body: queryValue(query, "body"),
  }
}

function parseMatMsg(text: string): ScannedContent {
  const fields = splitEscaped(text, "MATMSG:".length)
  return { kind: "email", to: fieldValue(fields, "TO"), subject: fieldValue(fields, "SUB"), body: fieldValue(fields, "BODY") }
}

function parseSms(text: string): ScannedContent {
  const colon = text.indexOf(":")
  const rest = text.slice(colon + 1)
  if (/^(sms|mms)to$/i.test(text.slice(0, colon))) {
    const [number, ...message] = rest.split(":")
    return { kind: "sms", number: number.trim(), message: message.join(":") }
  }
  const [number, ...query] = rest.split(/[?&]/)
  return { kind: "sms", number: safeDecode(number).trim(), message: queryValue(query.join("&"), "body") }
}

function parseGeo(text: string): ScannedContent {
  const match = /^geo:\s*(-?\d{1,3}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)(?:,-?[\d.]+)?(?:;[^?]*)?(?:\?(.*))?$/i.exec(text)
  const latitude = Number(match?.[1])
  const longitude = Number(match?.[2])
  if (!match || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    return { kind: "text" }
  }
  return { kind: "geo", latitude, longitude, place: queryValue(match[3] ?? "", "q").replace(/\+/g, " ") }
}

function readTlv(text: string): Map<string, string> | null {
  const entries = new Map<string, string>()
  let index = 0
  while (index < text.length) {
    const header = /^(\d{2})(\d{2})$/.exec(text.slice(index, index + 4))
    const end = index + 4 + Number(header?.[2])
    if (!header || end > text.length) {
      return null
    }
    entries.set(header[1], text.slice(index + 4, end))
    index = end
  }
  return entries
}

function parsePix(text: string): ScannedContent {
  const root = crc16(text.slice(0, -4)) === text.slice(-4).toUpperCase() ? readTlv(text) : null
  if (!root) {
    return { kind: "pix", valid: false }
  }
  let account: Map<string, string> | null = null
  for (const [id, value] of root) {
    if (Number(id) >= 26 && Number(id) <= 51 && value.toLowerCase().includes(PIX_GUI)) {
      account = readTlv(value)
    }
  }
  const amount = root.get("54") ?? ""
  return {
    kind: "pix",
    valid: true,
    name: (root.get("59") ?? "").trim(),
    city: (root.get("60") ?? "").trim(),
    amount: /^\d+(\.\d{1,2})?$/.test(amount) && Number(amount) > 0 ? Number(amount) : null,
    key: account?.get("01") ?? "",
    description: account?.get("02") ?? "",
  }
}

function recognizeLink(url: URL): ScannedContent {
  const host = url.hostname.toLowerCase()
  if (host === "chat.whatsapp.com") {
    return { kind: "link", tipo: "whatsappGroup" }
  }
  if (host === "wa.me" || host === "api.whatsapp.com") {
    const number = (url.searchParams.get("phone") ?? url.pathname).replace(/\D/g, "")
    return number
      ? { kind: "whatsapp", number: `+${number}`, message: url.searchParams.get("text") ?? "" }
      : { kind: "link", tipo: "whatsapp" }
  }
  const isAppPage = url.pathname === "/app" && readAppPageParams(Object.fromEntries(url.searchParams)) !== null
  if (isAppPage || hostIs(host, "apps.apple.com", "itunes.apple.com", "testflight.apple.com", "play.google.com")) {
    return { kind: "link", tipo: "appstore" }
  }
  if (hostIs(host, "spotify.com", "spotify.link", "youtube.com", "youtu.be")) {
    return { kind: "link", tipo: "spotify" }
  }
  if (hostIs(host, "zoom.us", "zoom.com", "meet.google.com", "teams.microsoft.com", "teams.live.com")) {
    return { kind: "link", tipo: "zoom" }
  }
  return { kind: "link", tipo: "url" }
}

export function recognizeScan(raw: string): ScannedContent {
  const text = raw.trim()
  const url = openableUrl(text)
  if (url) {
    return recognizeLink(url)
  }
  if (/^WIFI:/i.test(text)) {
    return parseWifi(text)
  }
  if (/^BEGIN:VCARD/i.test(text)) {
    return parseVCard(text)
  }
  if (/^MECARD:/i.test(text)) {
    return parseMeCard(text)
  }
  if (/^BEGIN:(VEVENT|VCALENDAR)/i.test(text) && /BEGIN:VEVENT/i.test(text)) {
    return parseEvent(text)
  }
  if (/^mailto:./i.test(text)) {
    return parseMail(text)
  }
  if (/^MATMSG:/i.test(text)) {
    return parseMatMsg(text)
  }
  if (/^(sms|mms)(to)?:./i.test(text)) {
    return parseSms(text)
  }
  if (/^tel:./i.test(text)) {
    return { kind: "phone", number: safeDecode(text.slice(4)).trim() }
  }
  if (/^geo:/i.test(text)) {
    return parseGeo(text)
  }
  if (text.startsWith("000201") && text.toLowerCase().includes(PIX_GUI)) {
    return parsePix(text)
  }
  const app = APP_RE.exec(text)
  if (app) {
    return { kind: "appstore", name: app[1], ios: app[2], android: app[3] }
  }
  const coupon = COUPON_RE.exec(text)
  if (coupon) {
    return { kind: "cupom", code: coupon[1] }
  }
  const menu = MENU_RE.exec(text)
  if (menu) {
    return { kind: "menu", name: menu[1] }
  }
  return { kind: "text" }
}

export function scanType(content: ScannedContent): TipoConteudoQR {
  if (content.kind === "text") {
    return "url"
  }
  return content.kind === "link" ? content.tipo : content.kind
}

export function maskSecrets(raw: string): string {
  const offset = raw.length - raw.trimStart().length
  if (!/^WIFI:/i.test(raw.slice(offset))) {
    return raw
  }
  return splitEscaped(raw, offset + "WIFI:".length)
    .filter((field) => field.key === "P" && field.value)
    .reverse()
    .reduce((text, { range }) => `${text.slice(0, range.start)}••••••••${text.slice(range.end)}`, raw)
}
