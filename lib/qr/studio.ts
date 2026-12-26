import { sameVisual, type VisualFields } from "./look"
import { strongestLevel } from "./matrix"
import { buildQrPayload, type PayloadOptions } from "./payload"
import { FAVORITE_LIMIT, trimHistory } from "./storage"
import {
  CONTENT_FIELDS_BY_TYPE,
  CONTENT_TYPES,
  DEFAULT_CONTENT,
  pickContentFields,
  type EntradaQRCode,
  type QrContentFields,
  type TipoConteudoQR,
} from "./types"

export interface GeneratedCode {
  id: string
  tipo: TipoConteudoQR
  valor: string
  conteudo: Partial<QrContentFields>
  visual: VisualFields
  vez: number
}

export type StageState = "exemplo" | "previa" | "pronto"

export interface StageCode {
  estado: StageState
  valor: string
}

export interface LiveCode {
  valor: string
  rotulo: string
}

export interface GenerationInput {
  tipo: TipoConteudoQR
  valor: string
  rotulo: string
  conteudo: QrContentFields
  visual: VisualFields
}

export interface Clock {
  agora: number
  novoId: () => string
}

const NOTE_FIELDS: readonly (keyof QrContentFields)[] = [
  "whatsappGroupMensagem",
  "appstoreNome",
  "spotifyTipo",
  "spotifyTitulo",
  "spotifyArtista",
  "zoomTipo",
  "zoomId",
  "zoomSenha",
  "zoomTitulo",
]
const NOT_ENCODED: readonly (keyof QrContentFields)[] = [...NOTE_FIELDS, "pixTipoChave"]

const TWINS: Partial<Record<TipoConteudoQR, TipoConteudoQR>> = {
  whatsapp: "whatsappGroup",
  whatsappGroup: "whatsapp",
}

export function tileFor(tipo: TipoConteudoQR, visiveis: readonly TipoConteudoQR[]): TipoConteudoQR | null {
  if (visiveis.includes(tipo)) {
    return tipo
  }
  const twin = TWINS[tipo]
  return twin && visiveis.includes(twin) ? twin : null
}

export function withVisibleType(tipo: TipoConteudoQR, visiveis: readonly TipoConteudoQR[]): readonly TipoConteudoQR[] {
  return tileFor(tipo, visiveis) ? visiveis : CONTENT_TYPES.filter((item) => item === tipo || visiveis.includes(item))
}

export function contentFromEntry(entry: EntradaQRCode): QrContentFields {
  const conteudo = { ...DEFAULT_CONTENT }
  for (const field of CONTENT_FIELDS_BY_TYPE[entry.tipoConteudo]) {
    if (entry[field] !== undefined) {
      Object.assign(conteudo, { [field]: entry[field] })
    }
  }
  if (entry.tipoConteudo === "url" && !entry.inputUrl) {
    conteudo.inputUrl = entry.valorQR
  }
  return conteudo
}

export function visualFromEntry(entry: EntradaQRCode): VisualFields {
  return {
    corFrente: entry.corFrente,
    corFundo: entry.corFundo,
    corCantos: entry.corCantos,
    formatoPontos: entry.formatoPontos,
    formatoCantos: entry.formatoCantos,
    tamanho: entry.tamanho,
    nivel: entry.nivel,
    margem: entry.margem,
    habilitarCustomizacaoLogo: entry.habilitarCustomizacaoLogo,
    logoDataUri: entry.logoDataUri,
    logoTamanhoRatio: entry.logoTamanhoRatio,
    escavarLogo: entry.escavarLogo,
    habilitarCustomizacaoFundo: entry.habilitarCustomizacaoFundo,
    imagemFundo: entry.imagemFundo,
    habilitarCustomizacaoFrame: entry.habilitarCustomizacaoFrame,
    tipoFrameSelecionado: entry.tipoFrameSelecionado,
    textoFrame: entry.textoFrame,
  }
}

export function contentChanged(gerado: GeneratedCode, tipo: TipoConteudoQR, conteudo: QrContentFields): boolean {
  if (gerado.tipo !== tipo) {
    return true
  }
  return CONTENT_FIELDS_BY_TYPE[tipo].some((field) => !NOT_ENCODED.includes(field) && gerado.conteudo[field] !== conteudo[field])
}

export function livePayload(tipo: TipoConteudoQR, conteudo: QrContentFields, options: PayloadOptions): LiveCode | null {
  const result = buildQrPayload(tipo, conteudo, options)
  return result.ok && strongestLevel(result.value) ? { valor: result.value, rotulo: result.label } : null
}

export function stageCode(gerado: GeneratedCode | null, tipo: TipoConteudoQR, conteudo: QrContentFields, vivo: string | null, exemplo: string): StageCode {
  if (gerado && (!contentChanged(gerado, tipo, conteudo) || (gerado.tipo === tipo && gerado.valor === vivo))) {
    return { estado: "pronto", valor: gerado.valor }
  }
  return vivo ? { estado: "previa", valor: vivo } : { estado: "exemplo", valor: exemplo }
}

export function recordGeneration(
  historico: readonly EntradaQRCode[],
  { tipo, valor, rotulo, conteudo, visual }: GenerationInput,
  { agora, novoId }: Clock,
): { historico: EntradaQRCode[]; entrada: EntradaQRCode } {
  const same = historico.filter((entry) => entry.tipoConteudo === tipo && entry.valorQR === valor)
  const exact = same.find((entry) => sameVisual(visualFromEntry(entry), visual))
  const reused = exact ?? same.find((entry) => !entry.favorite)
  const entrada: EntradaQRCode = {
    ...pickContentFields(tipo, conteudo),
    ...visual,
    id: reused?.id ?? novoId(),
    tipoConteudo: tipo,
    inputOriginal: rotulo,
    valorQR: valor,
    favorite: reused?.favorite ?? false,
    tags: (reused ?? same[0])?.tags ?? [],
    timestamp: agora,
  }
  return { entrada, historico: trimHistory([entrada, ...historico.filter((entry) => entry.id !== entrada.id)]) }
}

export function syncLook(
  historico: readonly EntradaQRCode[],
  id: string,
  visual: VisualFields,
  { agora, novoId }: Clock,
): { historico: readonly EntradaQRCode[]; id: string } {
  const entry = historico.find((item) => item.id === id)
  if (!entry || sameVisual(visualFromEntry(entry), visual)) {
    return { historico, id }
  }
  if (!entry.favorite) {
    return { id, historico: historico.map((item) => (item === entry ? { ...entry, ...visual } : item)) }
  }
  const copy: EntradaQRCode = { ...entry, ...visual, id: novoId(), favorite: false, timestamp: agora }
  return { id: copy.id, historico: trimHistory([copy, ...historico]) }
}

function changedNotes(gerado: GeneratedCode, saved: QrContentFields, conteudo: QrContentFields): (keyof QrContentFields)[] {
  return CONTENT_FIELDS_BY_TYPE[gerado.tipo].filter(
    (field) => NOTE_FIELDS.includes(field) && gerado.conteudo[field] !== conteudo[field] && saved[field] !== conteudo[field],
  )
}

export function replacesNotes(historico: readonly EntradaQRCode[], gerado: GeneratedCode, conteudo: QrContentFields): boolean {
  const entry = historico.find((item) => item.id === gerado.id)
  const saved = entry && contentFromEntry(entry)
  return !!saved && changedNotes(gerado, saved, conteudo).some((field) => saved[field] !== "")
}

export function saveNotes(
  historico: readonly EntradaQRCode[],
  gerado: GeneratedCode,
  conteudo: QrContentFields,
  labelOf: (conteudo: QrContentFields) => string | undefined,
  replace: boolean,
): { historico: readonly EntradaQRCode[]; escritas: Partial<QrContentFields> } {
  const entry = historico.find((item) => item.id === gerado.id)
  if (!entry) {
    return { historico, escritas: {} }
  }
  const saved = contentFromEntry(entry)
  const fields = changedNotes(gerado, saved, conteudo)
  if (fields.length === 0 || (!replace && fields.some((field) => saved[field] !== ""))) {
    return { historico, escritas: {} }
  }
  const escritas: Partial<QrContentFields> = Object.fromEntries(fields.map((field) => [field, conteudo[field]]))
  const next = { ...saved, ...escritas }
  const noted: EntradaQRCode = { ...entry, ...pickContentFields(entry.tipoConteudo, next), inputOriginal: labelOf(next) ?? entry.inputOriginal }
  return { historico: historico.map((item) => (item === entry ? noted : item)), escritas }
}

export function toggleFavorite(historico: readonly EntradaQRCode[], id: string): EntradaQRCode[] {
  const next = historico.map((entry) => (entry.id === id ? { ...entry, favorite: !entry.favorite } : entry))
  if (trimHistory(next).some((entry) => entry.id === id)) {
    return next
  }
  const moved = next.filter((entry) => entry.id === id)
  return [...moved, ...next.filter((entry) => entry.id !== id)]
}

export function putBack<T extends { id: string }>(list: readonly T[], item: T, index: number): T[] {
  if (list.some((current) => current.id === item.id)) {
    return [...list]
  }
  return [...list.slice(0, index), item, ...list.slice(index)]
}

export function restoreEntry(
  historico: readonly EntradaQRCode[],
  apagado: EntradaQRCode,
  index: number,
): { historico: EntradaQRCode[]; semEstrela: boolean } {
  const semEstrela = !!apagado.favorite && historico.filter((entry) => entry.favorite).length >= FAVORITE_LIMIT
  const entry = semEstrela ? { ...apagado, favorite: false } : apagado
  const restored = putBack(historico, entry, index)
  const fits = trimHistory(restored).some((item) => item.id === entry.id)
  return { historico: fits ? restored : [entry, ...historico], semEstrela }
}

export function longestTextField(tipo: TipoConteudoQR, conteudo: QrContentFields): keyof QrContentFields {
  const size = (field: keyof QrContentFields) => {
    const value = conteudo[field]
    return typeof value === "string" ? value.length : 0
  }
  return CONTENT_FIELDS_BY_TYPE[tipo].reduce((longest, field) => (size(field) > size(longest) ? field : longest))
}
