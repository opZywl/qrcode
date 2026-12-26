import { QR_BYTE_CAPACITY } from "./payload"
import {
  CONTENT_TYPES,
  ERROR_LEVELS,
  FRAME_TYPES,
  FRAMES_WITH_CUSTOM_TEXT,
  MARGIN_RANGE,
  SIZE_RANGE,
  type EntradaQRCode,
  type NivelCorrecaoErro,
  type TipoConteudoQR,
  type TipoFrame,
} from "./types"
import { toHttpUrl } from "./url"
import { LANGUAGES, type AppLanguage } from "@/lib/i18n"

export interface QrEventPayload {
  tipo: TipoConteudoQR
  caracteres: number
  dominio: string | null
  tamanho: number
  nivel: NivelCorrecaoErro
  margem: number
  corFrente: string
  corFundo: string
  logo: boolean
  fundo: boolean
  moldura: TipoFrame
  textoMoldura: boolean
  idioma: AppLanguage
  dispositivo: "mobile" | "desktop"
}

export const LOCAL_ADDRESS = "local"

const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i
const IPV4_RE = /^(\d{1,3}\.){3}\d{1,3}$/
const DOMAIN_RE = /^(?=.{1,253}$)[a-z0-9_-]+(?:\.[a-z0-9_-]+)+$/i

const LINK_TYPES: readonly TipoConteudoQR[] = ["url", "appstore", "spotify", "zoom"]

function domainOf(value: string): string | null {
  const hostname = toHttpUrl(value)?.hostname
  if (!hostname) {
    return null
  }
  if (!hostname.includes(".") || IPV4_RE.test(hostname)) {
    return LOCAL_ADDRESS
  }
  return DOMAIN_RE.test(hostname) ? hostname : null
}

export function buildQrEventPayload(
  entry: EntradaQRCode,
  idioma: AppLanguage,
  dispositivo: "mobile" | "desktop",
): QrEventPayload {
  const moldura = entry.habilitarCustomizacaoFrame ? (entry.tipoFrameSelecionado ?? "none") : "none"
  return {
    tipo: entry.tipoConteudo,
    caracteres: Array.from(entry.valorQR).length,
    dominio: LINK_TYPES.includes(entry.tipoConteudo) ? domainOf(entry.valorQR) : null,
    tamanho: entry.tamanho,
    nivel: entry.nivel,
    margem: entry.margem,
    corFrente: entry.corFrente,
    corFundo: entry.corFundo,
    logo: !!(entry.habilitarCustomizacaoLogo && entry.logoDataUri),
    fundo: !!(entry.habilitarCustomizacaoFundo && entry.imagemFundo),
    moldura,
    textoMoldura: FRAMES_WITH_CUSTOM_TEXT.includes(moldura) && !!entry.textoFrame?.trim(),
    idioma,
    dispositivo,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isDomain(value: unknown): value is string | null {
  return value === null || value === LOCAL_ADDRESS || (typeof value === "string" && DOMAIN_RE.test(value))
}

function inList<T extends string>(value: unknown, list: readonly T[]): value is T {
  return typeof value === "string" && (list as readonly string[]).includes(value)
}

export function parseQrEventPayload(raw: unknown): QrEventPayload | null {
  if (!isRecord(raw)) {
    return null
  }
  const { tipo, caracteres, dominio, tamanho, nivel, margem, corFrente, corFundo, logo, fundo, moldura, textoMoldura, idioma, dispositivo } = raw
  if (
    !inList(tipo, CONTENT_TYPES) ||
    typeof caracteres !== "number" ||
    !Number.isFinite(caracteres) ||
    !isDomain(dominio) ||
    typeof tamanho !== "number" ||
    !Number.isFinite(tamanho) ||
    !inList(nivel, ERROR_LEVELS) ||
    typeof margem !== "number" ||
    !Number.isFinite(margem) ||
    typeof corFrente !== "string" ||
    !HEX_COLOR_RE.test(corFrente) ||
    typeof corFundo !== "string" ||
    !HEX_COLOR_RE.test(corFundo) ||
    typeof logo !== "boolean" ||
    typeof fundo !== "boolean" ||
    !inList(moldura, FRAME_TYPES) ||
    typeof textoMoldura !== "boolean" ||
    !inList(idioma, LANGUAGES) ||
    (dispositivo !== "mobile" && dispositivo !== "desktop")
  ) {
    return null
  }
  return {
    tipo,
    caracteres: Math.min(QR_BYTE_CAPACITY.L, Math.max(0, Math.round(caracteres))),
    dominio,
    tamanho: Math.min(SIZE_RANGE.max, Math.max(SIZE_RANGE.min, Math.round(tamanho))),
    nivel,
    margem: Math.min(MARGIN_RANGE.max, Math.max(MARGIN_RANGE.min, Math.round(margem))),
    corFrente,
    corFundo,
    logo,
    fundo,
    moldura,
    textoMoldura,
    idioma,
    dispositivo,
  }
}
