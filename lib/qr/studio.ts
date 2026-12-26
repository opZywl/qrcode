import { withoutImages } from "./library"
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
  rascunho?: Partial<QrContentFields>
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

const TEXT_NOTES: readonly (keyof QrContentFields)[] = [
  "whatsappGroupMensagem",
  "appstoreNome",
  "spotifyTitulo",
  "spotifyArtista",
  "zoomId",
  "zoomSenha",
  "zoomTitulo",
]
const CHOICE_NOTES: readonly (keyof QrContentFields)[] = ["spotifyTipo", "zoomTipo"]
const SIMPLIFIED_IN_CODE: readonly (keyof QrContentFields)[] = ["pixNome", "pixCidade", "pixDescricao"]
const NOT_ENCODED: readonly (keyof QrContentFields)[] = [...TEXT_NOTES, ...CHOICE_NOTES, "pixTipoChave"]
const EDITABLE_AFTER: readonly (keyof QrContentFields)[] = [...TEXT_NOTES, ...CHOICE_NOTES, ...SIMPLIFIED_IN_CODE]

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
  semEspaco: ReadonlySet<string>,
  { agora, novoId }: Clock,
): { historico: readonly EntradaQRCode[]; id: string } {
  const entry = historico.find((item) => item.id === id)
  if (!entry || sameVisual(visualFromEntry(entry), visual)) {
    return { historico, id }
  }
  if (!entry.favorite || sameVisual(visualFromEntry(entry), withoutImages(visual, semEspaco))) {
    return { id, historico: historico.map((item) => (item === entry ? { ...entry, ...visual } : item)) }
  }
  const copy: EntradaQRCode = { ...entry, ...visual, id: novoId(), favorite: false, timestamp: agora }
  return { id: copy.id, historico: trimHistory([copy, ...historico]) }
}

function sameText(a: unknown, b: unknown): boolean {
  return typeof a === "string" && typeof b === "string" ? a.trim() === b.trim() : a === b
}

function changedNotes(gerado: GeneratedCode, saved: QrContentFields, conteudo: QrContentFields) {
  const changed = CONTENT_FIELDS_BY_TYPE[gerado.tipo].filter(
    (field) => EDITABLE_AFTER.includes(field) && !sameText(gerado.conteudo[field], conteudo[field]) && !sameText(saved[field], conteudo[field]),
  )
  const fillsIn = (field: keyof QrContentFields) =>
    TEXT_NOTES.includes(field) && (sameText(saved[field], "") || saved[field] === gerado.rascunho?.[field])
  return { filled: changed.filter(fillsIn), replaced: changed.filter((field) => !fillsIn(field)) }
}

export function replacesNotes(historico: readonly EntradaQRCode[], gerado: GeneratedCode, conteudo: QrContentFields): boolean {
  const entry = historico.find((item) => item.id === gerado.id)
  return !!entry && changedNotes(gerado, contentFromEntry(entry), conteudo).replaced.length > 0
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
  const { filled, replaced } = changedNotes(gerado, saved, conteudo)
  const nextCode = replaced.some((field) => TEXT_NOTES.includes(field))
  const fields = replace ? [...filled, ...replaced] : nextCode ? [] : filled
  if (fields.length === 0) {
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
