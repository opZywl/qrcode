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
  resumo: string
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

const MAX_SUMMARY = 200
const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i
const IPV4_RE = /^(\d{1,3}\.){3}\d{1,3}$/

const LINK_TYPES: readonly TipoConteudoQR[] = ["url", "appstore", "spotify", "zoom"]

type SummarySource = Pick<EntradaQRCode, "tipoConteudo" | "valorQR">

function truncate(value: string, max = MAX_SUMMARY): string {
  const clean = value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim()
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean
}

function domainOf(value: string): string | null {
  const url = toHttpUrl(value)
  if (!url) {
    return null
  }
  return !url.hostname.includes(".") || IPV4_RE.test(url.hostname) ? "endereço local" : url.hostname
}

export function summarizeForLog({ tipoConteudo, valorQR }: SummarySource): string {
  const size = Array.from(valorQR).length
  const count = `${size} ${size === 1 ? "caractere" : "caracteres"}`
  const domain = LINK_TYPES.includes(tipoConteudo) ? domainOf(valorQR) : null
  return truncate(domain ? `${domain} (${count})` : count)
}

export function buildQrEventPayload(
  entry: EntradaQRCode,
  idioma: AppLanguage,
  dispositivo: "mobile" | "desktop",
): QrEventPayload {
  const moldura = entry.habilitarCustomizacaoFrame ? (entry.tipoFrameSelecionado ?? "none") : "none"
  return {
    tipo: entry.tipoConteudo,
    resumo: summarizeForLog(entry),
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

function inList<T extends string>(value: unknown, list: readonly T[]): value is T {
  return typeof value === "string" && (list as readonly string[]).includes(value)
}

export function parseQrEventPayload(raw: unknown): QrEventPayload | null {
  if (!isRecord(raw)) {
    return null
  }
  const { tipo, resumo, tamanho, nivel, margem, corFrente, corFundo, logo, fundo, moldura, textoMoldura, idioma, dispositivo } = raw
  if (
    !inList(tipo, CONTENT_TYPES) ||
    typeof resumo !== "string" ||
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
    resumo: truncate(resumo),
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
