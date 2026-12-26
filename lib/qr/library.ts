import {
  STORAGE_KEYS,
  TEMPLATE_LIMIT,
  resolveVisibleTypes,
  sanitizeHistory,
  sanitizeImageBook,
  sanitizeTemplates,
  trimHistory,
} from "./storage"
import { DEFAULT_VISIBLE_TYPES, type EntradaQRCode, type TipoConteudoQR, type VisualTemplateQRCode } from "./types"

export interface QrLibrary {
  historico: readonly EntradaQRCode[]
  templatesVisuais: readonly VisualTemplateQRCode[]
  tiposVisiveis: readonly TipoConteudoQR[]
}

export interface PersistResult {
  status: "saved" | "failed"
  semImagem: readonly string[]
  novos: readonly string[]
}

export interface LibraryStorage {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
  removeItem: (key: string) => void
}

export interface LibraryStore {
  getSnapshot: () => QrLibrary
  getServerSnapshot: () => QrLibrary
  subscribe: (listener: () => void) => () => void
  refresh: () => void
  update: (change: (current: QrLibrary) => QrLibrary) => PersistResult
}

interface WithImages {
  logoDataUri?: string
  imagemFundo?: string
  habilitarCustomizacaoLogo?: boolean
  habilitarCustomizacaoFundo?: boolean
}

type Raw = Record<string, string | null>

const SAVED: PersistResult = { status: "saved", semImagem: [], novos: [] }
const FAILED: PersistResult = { status: "failed", semImagem: [], novos: [] }
const EMPTY: QrLibrary = { historico: [], templatesVisuais: [], tiposVisiveis: DEFAULT_VISIBLE_TYPES }
const DATA_KEYS = [STORAGE_KEYS.images, STORAGE_KEYS.history, STORAGE_KEYS.templates] as const
const WATCHED_KEYS = [...DATA_KEYS, STORAGE_KEYS.visibleTypes, STORAGE_KEYS.visibleTypesVersion] as const

export function imageRef(dataUrl: string): string {
  let first = 0xdeadbeef
  let second = 0x41c6ce57
  for (let index = 0; index < dataUrl.length; index++) {
    const code = dataUrl.charCodeAt(index)
    first = Math.imul(first ^ code, 2654435761)
    second = Math.imul(second ^ code, 1597334677)
  }
  first = Math.imul(first ^ (first >>> 16), 2246822507) ^ Math.imul(second ^ (second >>> 13), 3266489909)
  second = Math.imul(second ^ (second >>> 16), 2246822507) ^ Math.imul(first ^ (first >>> 13), 3266489909)
  const hash = 4294967296 * (2097151 & second) + (first >>> 0)
  return `${hash.toString(36)}-${dataUrl.length.toString(36)}`
}

function createReferences() {
  const known = new Map<string, string>()
  return (dataUrl: string) => {
    const existing = known.get(dataUrl)
    if (existing) {
      return existing
    }
    const ref = imageRef(dataUrl)
    known.set(dataUrl, ref)
    return ref
  }
}

function parse(raw: string | null): unknown {
  if (raw === null) {
    return null
  }
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function load(raw: Raw): QrLibrary {
  const images = sanitizeImageBook(parse(raw[STORAGE_KEYS.images]))
  return {
    historico: sanitizeHistory(parse(raw[STORAGE_KEYS.history]), images),
    templatesVisuais: sanitizeTemplates(parse(raw[STORAGE_KEYS.templates]), images),
    tiposVisiveis: resolveVisibleTypes(parse(raw[STORAGE_KEYS.visibleTypes]), raw[STORAGE_KEYS.visibleTypesVersion] !== null),
  }
}

function imagesOf(item: WithImages): string[] {
  return [item.logoDataUri, item.imagemFundo].filter((image): image is string => !!image)
}

export function withoutImages<T extends WithImages>(item: T, dropped: ReadonlySet<string>): T {
  const logo = !!item.logoDataUri && dropped.has(item.logoDataUri)
  const background = !!item.imagemFundo && dropped.has(item.imagemFundo)
  if (!logo && !background) {
    return item
  }
  return {
    ...item,
    ...(logo ? { logoDataUri: undefined, habilitarCustomizacaoLogo: false } : {}),
    ...(background ? { imagemFundo: undefined, habilitarCustomizacaoFundo: false } : {}),
  }
}

function allImages({ historico, templatesVisuais }: QrLibrary): Set<string> {
  return new Set([...historico, ...templatesVisuais].flatMap(imagesOf))
}

function dropOrder({ historico, templatesVisuais }: QrLibrary, stored: ReadonlySet<string>): string[] {
  const common = historico.filter((entry) => !entry.favorite).reverse().flatMap(imagesOf)
  const chosen = [...historico.filter((entry) => entry.favorite).reverse(), ...[...templatesVisuais].reverse()].flatMap(imagesOf)
  const lastToGo = [...common, ...chosen.filter((image) => !stored.has(image)), ...chosen.filter((image) => stored.has(image))]
  return [...new Set(lastToGo.reverse())].reverse()
}

function dropAttempts(library: QrLibrary, stored: ReadonlySet<string>): string[][] {
  const order = dropOrder(library, stored)
  const added = order.filter((image) => !stored.has(image))
  const older = added.length > 0 ? order.slice(0, order.indexOf(added[0])) : order
  const others = added.length > 0 ? order.filter((image) => stored.has(image)) : []
  const growing = (images: string[]) => images.map((_, index) => images.slice(0, index + 1))
  return [...growing(older), ...growing(added), ...growing(others).map((images) => [...added, ...images])]
}

function pack(library: QrLibrary, reference: (dataUrl: string) => string): Raw {
  const images: Record<string, string> = {}
  const packItem = <T extends WithImages>({ logoDataUri, imagemFundo, ...rest }: T) => {
    const packed: Record<string, unknown> = { ...rest }
    if (logoDataUri) {
      packed.logoRef = reference(logoDataUri)
      images[reference(logoDataUri)] = logoDataUri
    }
    if (imagemFundo) {
      packed.fundoRef = reference(imagemFundo)
      images[reference(imagemFundo)] = imagemFundo
    }
    return packed
  }
  const history = library.historico.map(packItem)
  const templates = library.templatesVisuais.map(packItem)
  return {
    [STORAGE_KEYS.images]: Object.keys(images).length ? JSON.stringify(images) : null,
    [STORAGE_KEYS.history]: history.length ? JSON.stringify(history) : null,
    [STORAGE_KEYS.templates]: templates.length ? JSON.stringify(templates) : null,
  }
}

function writeAll(storage: LibraryStorage, next: Raw, before: Raw, clearFirst: boolean): boolean {
  const changed = DATA_KEYS.filter((key) => next[key] !== before[key])
  const apply = (values: Raw) => {
    changed.filter((key) => clearFirst || values[key] === null).forEach((key) => storage.removeItem(key))
    for (const key of changed) {
      const value = values[key]
      if (value !== null) {
        storage.setItem(key, value)
      }
    }
  }
  try {
    apply(next)
    return true
  } catch {
    try {
      apply(before)
    } catch {}
    return false
  }
}

export function createLibraryStore(open: () => LibraryStorage | null): LibraryStore {
  const listeners = new Set<() => void>()
  const reference = createReferences()
  let current: QrLibrary | null = null
  let seen: Raw = {}

  const readRaw = (): Raw => {
    const storage = open()
    const raw: Raw = {}
    for (const key of WATCHED_KEYS) {
      try {
        raw[key] = storage?.getItem(key) ?? null
      } catch {
        raw[key] = null
      }
    }
    return raw
  }

  const ensure = (): QrLibrary => {
    if (!current) {
      seen = readRaw()
      current = load(seen)
      try {
        open()?.removeItem(STORAGE_KEYS.legacyVisibleTypes)
      } catch {}
    }
    return current
  }

  const syncFromOutside = (): boolean => {
    ensure()
    const raw = readRaw()
    if (WATCHED_KEYS.every((key) => raw[key] === seen[key])) {
      return false
    }
    seen = raw
    current = load(raw)
    return true
  }

  const emit = () => listeners.forEach((listener) => listener())

  const saveData = (library: QrLibrary, stored: ReadonlySet<string>): { library: QrLibrary; result: PersistResult } => {
    const storage = open()
    if (!storage) {
      return { library, result: FAILED }
    }
    const whole = pack(library, reference)
    if (writeAll(storage, whole, seen, false) || writeAll(storage, whole, seen, true)) {
      return { library, result: SAVED }
    }
    for (const semImagem of dropAttempts(library, stored)) {
      const dropped = new Set(semImagem)
      const candidate: QrLibrary = {
        ...library,
        historico: library.historico.map((entry) => withoutImages(entry, dropped)),
        templatesVisuais: library.templatesVisuais.map((template) => withoutImages(template, dropped)),
      }
      if (writeAll(storage, pack(candidate, reference), seen, true)) {
        return { library: candidate, result: { status: "saved", semImagem, novos: semImagem.filter((image) => !stored.has(image)) } }
      }
    }
    return { library, result: FAILED }
  }

  const saveTypes = (types: readonly TipoConteudoQR[]): boolean => {
    try {
      const storage = open()
      storage?.setItem(STORAGE_KEYS.visibleTypes, JSON.stringify(types))
      storage?.setItem(STORAGE_KEYS.visibleTypesVersion, "2")
      return storage !== null
    } catch {
      return false
    }
  }

  return {
    getSnapshot: ensure,
    getServerSnapshot: () => EMPTY,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    refresh: () => {
      if (syncFromOutside()) {
        emit()
      }
    },
    update: (change) => {
      syncFromOutside()
      const previous = ensure()
      const changed = change(previous)
      if (changed === previous) {
        return SAVED
      }
      const next: QrLibrary = {
        historico: trimHistory(changed.historico),
        templatesVisuais: changed.templatesVisuais.slice(0, TEMPLATE_LIMIT),
        tiposVisiveis: changed.tiposVisiveis.length > 0 ? changed.tiposVisiveis : DEFAULT_VISIBLE_TYPES,
      }
      let result = SAVED
      current = next
      if (changed.historico !== previous.historico || changed.templatesVisuais !== previous.templatesVisuais) {
        const saved = saveData(next, allImages(previous))
        current = saved.library
        result = saved.result
      }
      if (changed.tiposVisiveis !== previous.tiposVisiveis && !saveTypes(next.tiposVisiveis)) {
        result = { ...result, status: "failed" }
      }
      seen = readRaw()
      emit()
      return result
    },
  }
}
