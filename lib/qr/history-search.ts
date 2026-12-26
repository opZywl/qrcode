import { CONTENT_FIELDS_BY_TYPE, type EntradaQRCode, type QrContentFields, type TipoConteudoQR } from "./types"

export interface HistoryFilter {
  busca: string
  soFavoritos: boolean
  etiqueta: string | null
}

const PASSWORD_MASK = "••••••"
const WIFI_PASSWORD_RE = /([:;]\s*P:)(?:\\[\s\S]?|(?!;(?:T|S|H|E|A|I|R|PH2):|;*\s*$)[^\\])*/gi
const HIDDEN_FIELDS: readonly (keyof QrContentFields)[] = ["wifiSenha", "zoomSenha"]
const OPTION_FIELDS: readonly (keyof QrContentFields)[] = [
  "wifiEncriptacao",
  "appstorePlataforma",
  "spotifyTipo",
  "zoomTipo",
  "cupomTipo",
  "pixTipoChave",
]

const SUMMARY_FIELDS: Record<TipoConteudoQR, readonly (keyof QrContentFields)[]> = {
  url: [],
  wifi: [],
  whatsapp: ["whatsappMensagem"],
  whatsappGroup: ["whatsappGroupMensagem"],
  phone: [],
  vcard: ["vcardOrganizacao", "vcardTitulo", "vcardTelefone", "vcardEmail"],
  vevent: ["veventLocalizacao", "veventDescricao"],
  email: ["emailAssunto", "emailCorpo"],
  sms: ["smsCorpo"],
  geo: [],
  pix: ["pixNome", "pixDescricao"],
  appstore: ["appstoreIosUrl", "appstoreAndroidUrl"],
  spotify: ["spotifyArtista", "spotifyUrl"],
  zoom: ["zoomUrl"],
  menu: ["menuCategoria", "menuDescricao", "menuItens"],
  cupom: ["cupomDescricao", "cupomValor"],
}

export function hideWifiPassword(value: string): string {
  const start = value.search(/WIFI:/i)
  return start < 0 ? value : value.slice(0, start) + value.slice(start).replace(WIFI_PASSWORD_RE, `$1${PASSWORD_MASK}`)
}

export function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
}

function decodeLink(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function searchText(entry: EntradaQRCode, typeName: string): string {
  const fields = CONTENT_FIELDS_BY_TYPE[entry.tipoConteudo]
    .filter((field) => !HIDDEN_FIELDS.includes(field) && !OPTION_FIELDS.includes(field))
    .map((field) => entry[field])
    .filter((value): value is string => typeof value === "string")
  const content = entry.tipoConteudo === "wifi" ? [] : [decodeLink(entry.valorQR)]
  return normalizeSearch(
    [entry.inputOriginal, ...fields, ...content].map(hideWifiPassword).concat(typeName, entry.tags ?? []).join("\n"),
  )
}

export function filterHistory(
  historico: readonly EntradaQRCode[],
  { busca, soFavoritos, etiqueta }: HistoryFilter,
  typeName: (tipo: TipoConteudoQR) => string,
): EntradaQRCode[] {
  const words = normalizeSearch(busca).split(" ").filter(Boolean)
  return historico.filter((entry) => {
    if ((soFavoritos && !entry.favorite) || (etiqueta !== null && !(entry.tags ?? []).includes(etiqueta))) {
      return false
    }
    if (words.length === 0) {
      return true
    }
    const text = searchText(entry, typeName(entry.tipoConteudo))
    return words.every((word) => text.includes(word))
  })
}

export function listTags(historico: readonly EntradaQRCode[], localeTag: string): string[] {
  return Array.from(new Set(historico.flatMap((entry) => entry.tags ?? []).filter(Boolean))).sort((a, b) => a.localeCompare(b, localeTag))
}

export function historyTitle(entry: EntradaQRCode): string {
  return hideWifiPassword(entry.inputOriginal).trim()
}

export function historySummary(entry: EntradaQRCode): string {
  const title = historyTitle(entry)
  const text = SUMMARY_FIELDS[entry.tipoConteudo]
    .map((field) => entry[field])
    .find((value): value is string => typeof value === "string" && !!value.trim() && value.trim() !== title)
  return text ? hideWifiPassword(text).trim() : ""
}

export function historyContent(entry: EntradaQRCode): string {
  return hideWifiPassword(entry.tipoConteudo === "url" ? entry.valorQR : decodeLink(entry.valorQR))
}
