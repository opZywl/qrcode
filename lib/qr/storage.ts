import { fitsInQr } from "./payload"
import {
  APPSTORE_PLATFORMS,
  CORNER_SHAPES,
  COUPON_TYPES,
  DEFAULT_CONTENT,
  DEFAULT_VISIBLE_TYPES,
  DOT_SHAPES,
  ERROR_LEVELS,
  FRAME_TEXT_MAX,
  FRAME_TYPES,
  LEGACY_DEFAULT_VISIBLE_TYPES,
  MARGIN_RANGE,
  MEDIA_TYPES,
  MEETING_TYPES,
  PIX_KEY_CHOICES,
  SIZE_RANGE,
  WIFI_ENCRYPTIONS,
  isContentType,
  type EntradaQRCode,
  type QrContentFields,
  type TipoConteudoQR,
  type VisualTemplateQRCode,
} from "./types"

export const STORAGE_KEYS = {
  history: "qrCodeHistorico",
  templates: "qrCodeVisualTemplates",
  visibleTypes: "qr_visible_types",
  visibleTypesVersion: "qrCodeTiposVersao",
  legacyVisibleTypes: "qrCodeTiposVisiveis",
  images: "qrCodeImagens",
} as const

export const HISTORY_LIMIT = 24
export const FAVORITE_LIMIT = 48
export const TEMPLATE_LIMIT = 12
export const MAX_TAGS = 8
export const MAX_TAG_LENGTH = 24

export type ImageBook = Readonly<Record<string, string>>

const MAX_IMAGE_DATA_URL_LENGTH = 3_500_000
const LAST_DATE = 8.64e15
const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i
const IMAGE_DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp|gif|avif|bmp|svg\+xml);base64,[a-z0-9+/]+=*$/i

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function asString(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.slice(0, maxLength) : ""
}

function asBoolean(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback
}

function asNumber(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback
}

function asDate(value: unknown, fallback = 0): number {
  return typeof value === "number" && value > 0 && value <= LAST_DATE ? value : fallback
}

function asEnum<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : fallback
}

export function isSafeColor(value: unknown): value is string {
  return typeof value === "string" && HEX_COLOR_RE.test(value)
}

export function isSafeImageDataUrl(value: unknown): value is string {
  return typeof value === "string" && value.length <= MAX_IMAGE_DATA_URL_LENGTH && IMAGE_DATA_URL_RE.test(value)
}

function asImage(value: unknown, ref: unknown, images: ImageBook): string | undefined {
  if (isSafeImageDataUrl(value)) {
    return value
  }
  const stored = typeof ref === "string" && Object.hasOwn(images, ref) ? images[ref] : undefined
  return isSafeImageDataUrl(stored) ? stored : undefined
}

export function sanitizeImageBook(raw: unknown): ImageBook {
  return isRecord(raw)
    ? Object.fromEntries(Object.entries(raw).filter((pair): pair is [string, string] => isSafeImageDataUrl(pair[1])))
    : {}
}

export function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
}

export function normalizeTags(tags: readonly string[]): string[] {
  return Array.from(
    new Set(
      tags
        .map((tag) => tag.trim())
        .filter(Boolean)
        .map((tag) => tag.slice(0, MAX_TAG_LENGTH)),
    ),
  ).slice(0, MAX_TAGS)
}

function sanitizeContentDetails(record: UnknownRecord): Partial<QrContentFields> {
  const details: Partial<QrContentFields> = {}

  for (const key of Object.keys(DEFAULT_CONTENT) as (keyof QrContentFields)[]) {
    const raw = record[key]
    if (typeof DEFAULT_CONTENT[key] === "boolean") {
      if (typeof raw === "boolean") {
        Object.assign(details, { [key]: raw })
      }
    } else if (typeof raw === "string") {
      Object.assign(details, { [key]: raw.slice(0, 4000) })
    }
  }

  if (details.wifiEncriptacao !== undefined) {
    details.wifiEncriptacao = asEnum(details.wifiEncriptacao, WIFI_ENCRYPTIONS, "WPA")
  }
  if (details.pixTipoChave !== undefined) {
    details.pixTipoChave = asEnum(details.pixTipoChave, PIX_KEY_CHOICES, "auto")
  }
  if (details.appstorePlataforma !== undefined) {
    details.appstorePlataforma = asEnum(details.appstorePlataforma, APPSTORE_PLATFORMS, "ambos")
  }
  if (details.spotifyTipo !== undefined) {
    details.spotifyTipo = asEnum(details.spotifyTipo, MEDIA_TYPES, "track")
  }
  if (details.zoomTipo !== undefined) {
    details.zoomTipo = asEnum(details.zoomTipo, MEETING_TYPES, "zoom")
  }
  if (details.cupomTipo !== undefined) {
    details.cupomTipo = asEnum(details.cupomTipo, COUPON_TYPES, "desconto")
  }

  return details
}

function sanitizeShapes(record: UnknownRecord) {
  return {
    corCantos: isSafeColor(record.corCantos) ? record.corCantos : undefined,
    formatoPontos: asEnum(record.formatoPontos, DOT_SHAPES, "square"),
    formatoCantos: asEnum(record.formatoCantos, CORNER_SHAPES, "square"),
  }
}

export function sanitizeHistoryEntry(raw: unknown, images: ImageBook = {}): EntradaQRCode | null {
  if (!isRecord(raw) || !isContentType(raw.tipoConteudo)) {
    return null
  }

  const valorQR = asString(raw.valorQR, 4000)
  const nivel = asEnum(raw.nivel, ERROR_LEVELS, "H")
  if (!valorQR || !fitsInQr(valorQR, nivel)) {
    return null
  }

  const logoDataUri = asImage(raw.logoDataUri, raw.logoRef, images)
  const imagemFundo = asImage(raw.imagemFundo, raw.fundoRef, images)
  const tipoFrameSelecionado = asEnum(raw.tipoFrameSelecionado, FRAME_TYPES, "none")
  const textoFrame = asString(raw.textoFrame, FRAME_TEXT_MAX)

  return {
    ...sanitizeContentDetails(raw),
    id: asString(raw.id, 64) || createId(),
    tipoConteudo: raw.tipoConteudo,
    inputOriginal: asString(raw.inputOriginal, 500),
    valorQR,
    favorite: asBoolean(raw.favorite),
    tags: Array.isArray(raw.tags) ? normalizeTags(raw.tags.filter((tag): tag is string => typeof tag === "string")) : [],
    corFrente: isSafeColor(raw.corFrente) ? raw.corFrente : "#000000",
    corFundo: isSafeColor(raw.corFundo) ? raw.corFundo : "#FFFFFF",
    ...sanitizeShapes(raw),
    tamanho: asNumber(raw.tamanho, SIZE_RANGE.min, SIZE_RANGE.max, 256),
    nivel,
    margem: asNumber(raw.margem, MARGIN_RANGE.min, MARGIN_RANGE.max, 4),
    habilitarCustomizacaoLogo: asBoolean(raw.habilitarCustomizacaoLogo) && !!logoDataUri,
    logoDataUri,
    logoTamanhoRatio: logoDataUri ? asNumber(raw.logoTamanhoRatio, 0.05, 0.4, 0.2) : undefined,
    escavarLogo: logoDataUri ? asBoolean(raw.escavarLogo, true) : undefined,
    habilitarCustomizacaoFundo: asBoolean(raw.habilitarCustomizacaoFundo) && !!imagemFundo,
    imagemFundo,
    habilitarCustomizacaoFrame: asBoolean(raw.habilitarCustomizacaoFrame) && tipoFrameSelecionado !== "none",
    tipoFrameSelecionado,
    textoFrame: textoFrame || undefined,
    timestamp: asDate(raw.timestamp),
  }
}

export function trimHistory(entries: readonly EntradaQRCode[]): EntradaQRCode[] {
  let favorites = 0
  let others = 0
  return entries.filter((entry) => (entry.favorite ? ++favorites <= FAVORITE_LIMIT : ++others <= HISTORY_LIMIT))
}

export function sanitizeHistory(raw: unknown, images: ImageBook = {}): EntradaQRCode[] {
  if (!Array.isArray(raw)) {
    return []
  }
  const seen = new Set<string>()
  return trimHistory(
    raw
      .map((item) => sanitizeHistoryEntry(item, images))
      .filter((entry): entry is EntradaQRCode => {
        if (!entry || seen.has(entry.id)) {
          return false
        }
        seen.add(entry.id)
        return true
      }),
  )
}

export function sanitizeTemplate(raw: unknown, images: ImageBook = {}): VisualTemplateQRCode | null {
  if (!isRecord(raw)) {
    return null
  }

  const name = asString(raw.name, 60).trim()
  if (!name) {
    return null
  }

  const logoDataUri = asImage(raw.logoDataUri, raw.logoRef, images)
  const imagemFundo = asImage(raw.imagemFundo, raw.fundoRef, images)
  const tipoFrameSelecionado = asEnum(raw.tipoFrameSelecionado, FRAME_TYPES, "none")
  const createdAt = asDate(raw.createdAt)

  return {
    id: asString(raw.id, 64) || createId(),
    name,
    createdAt,
    updatedAt: asDate(raw.updatedAt, createdAt),
    corFrente: isSafeColor(raw.corFrente) ? raw.corFrente : "#000000",
    corFundo: isSafeColor(raw.corFundo) ? raw.corFundo : "#FFFFFF",
    ...sanitizeShapes(raw),
    tamanho: asNumber(raw.tamanho, SIZE_RANGE.min, SIZE_RANGE.max, 256),
    nivel: asEnum(raw.nivel, ERROR_LEVELS, "H"),
    margem: asNumber(raw.margem, MARGIN_RANGE.min, MARGIN_RANGE.max, 4),
    habilitarCustomizacaoLogo: asBoolean(raw.habilitarCustomizacaoLogo) && !!logoDataUri,
    logoDataUri,
    logoTamanhoRatio: logoDataUri ? asNumber(raw.logoTamanhoRatio, 0.05, 0.4, 0.2) : undefined,
    escavarLogo: logoDataUri ? asBoolean(raw.escavarLogo, true) : undefined,
    habilitarCustomizacaoFundo: asBoolean(raw.habilitarCustomizacaoFundo) && !!imagemFundo,
    imagemFundo,
    habilitarCustomizacaoFrame: asBoolean(raw.habilitarCustomizacaoFrame) && tipoFrameSelecionado !== "none",
    tipoFrameSelecionado,
    textoFrame: asString(raw.textoFrame, FRAME_TEXT_MAX) || undefined,
  }
}

export function sanitizeTemplates(raw: unknown, images: ImageBook = {}): VisualTemplateQRCode[] {
  if (!Array.isArray(raw)) {
    return []
  }
  return raw
    .map((item) => sanitizeTemplate(item, images))
    .filter((template): template is VisualTemplateQRCode => template !== null)
    .slice(0, TEMPLATE_LIMIT)
}

export function sanitizeVisibleTypes(raw: unknown): TipoConteudoQR[] | null {
  if (!Array.isArray(raw)) {
    return null
  }
  const types = Array.from(new Set(raw.filter(isContentType)))
  return types.length > 0 ? types : null
}

export function resolveVisibleTypes(raw: unknown, chosenInThisVersion: boolean): readonly TipoConteudoQR[] {
  const types = sanitizeVisibleTypes(raw)
  if (!types) {
    return DEFAULT_VISIBLE_TYPES
  }
  const untouched =
    !chosenInThisVersion &&
    types.length === LEGACY_DEFAULT_VISIBLE_TYPES.length &&
    LEGACY_DEFAULT_VISIBLE_TYPES.every((tipo) => types.includes(tipo))
  return untouched ? DEFAULT_VISIBLE_TYPES : types
}
