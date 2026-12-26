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

export type PersistStatus = "saved" | "savedWithoutImages" | "failed"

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
  update: (change: (current: QrLibrary) => QrLibrary) => PersistStatus
}

interface WithImages {
  logoDataUri?: string
  imagemFundo?: string
  habilitarCustomizacaoLogo?: boolean
  habilitarCustomizacaoFundo?: boolean
}

type Raw = Record<string, string | null>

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

function withoutImages<T extends WithImages>(item: T, dropped: ReadonlySet<string>): T {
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

function dropOrder(library: QrLibrary): string[] {
  const [latest, ...older] = library.historico
  const keepLast = [
    ...older.filter((entry) => !entry.favorite).reverse(),
    ...(latest && !latest.favorite ? [latest] : []),
    ...library.historico.filter((entry) => entry.favorite).reverse(),
    ...[...library.templatesVisuais].reverse(),
  ]
  const order: string[] = []
  for (const item of keepLast) {
    for (const image of imagesOf(item)) {
      const previous = order.indexOf(image)
      if (previous >= 0) {
        order.splice(previous, 1)
      }
      order.push(image)
    }
  }
  return order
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

function writeAll(storage: LibraryStorage, next: Raw, before: Raw): boolean {
  const changed = DATA_KEYS.filter((key) => next[key] !== before[key])
  const apply = (values: Raw) => {
    changed.forEach((key) => storage.removeItem(key))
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

  const saveData = (library: QrLibrary): { library: QrLibrary; status: PersistStatus } => {
    const storage = open()
    if (!storage) {
      return { library, status: "failed" }
    }
    const droppable = dropOrder(library)
    for (let count = 0; count <= droppable.length; count++) {
      const dropped = new Set(droppable.slice(0, count))
      const candidate: QrLibrary =
        count === 0
          ? library
          : {
              ...library,
              historico: library.historico.map((entry) => withoutImages(entry, dropped)),
              templatesVisuais: library.templatesVisuais.map((template) => withoutImages(template, dropped)),
            }
      if (writeAll(storage, pack(candidate, reference), seen)) {
        return { library: candidate, status: count === 0 ? "saved" : "savedWithoutImages" }
      }
    }
    return { library, status: "failed" }
  }

  const saveTypes = (types: readonly TipoConteudoQR[]): PersistStatus => {
    try {
      const storage = open()
      if (!storage) {
        return "failed"
      }
      storage.setItem(STORAGE_KEYS.visibleTypes, JSON.stringify(types))
      storage.setItem(STORAGE_KEYS.visibleTypesVersion, "2")
      return "saved"
    } catch {
      return "failed"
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
        return "saved"
      }
      const next: QrLibrary = {
        historico: trimHistory(changed.historico),
        templatesVisuais: changed.templatesVisuais.slice(0, TEMPLATE_LIMIT),
        tiposVisiveis: changed.tiposVisiveis.length > 0 ? changed.tiposVisiveis : DEFAULT_VISIBLE_TYPES,
      }
      let status: PersistStatus = "saved"
      current = next
      if (changed.historico !== previous.historico || changed.templatesVisuais !== previous.templatesVisuais) {
        const result = saveData(next)
        current = result.library
        status = result.status
      }
      if (changed.tiposVisiveis !== previous.tiposVisiveis && saveTypes(next.tiposVisiveis) === "failed") {
        status = "failed"
      }
      seen = readRaw()
      emit()
      return status
    },
  }
}
