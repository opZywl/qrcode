import { describe, expect, it } from "vitest"
import { createLibraryStore, imageRef, type LibraryStorage } from "./library"
import { HISTORY_LIMIT, STORAGE_KEYS } from "./storage"
import { DEFAULT_VISIBLE_TYPES, LEGACY_DEFAULT_VISIBLE_TYPES, type EntradaQRCode, type VisualTemplateQRCode } from "./types"

function fakeStorage(quota = Number.POSITIVE_INFINITY) {
  const data = new Map<string, string>()
  const size = () => [...data].reduce((total, [key, value]) => total + key.length + value.length, 0)
  const storage: LibraryStorage = {
    getItem: (key) => data.get(key) ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => {
      const before = data.get(key)
      data.set(key, value)
      if (size() > quota) {
        if (before === undefined) {
          data.delete(key)
        } else {
          data.set(key, before)
        }
        throw new Error("QuotaExceededError")
      }
    },
  }
  return { storage, data, size }
}

function image(letter: string, length = 1000) {
  return `data:image/png;base64,${letter.repeat(length)}`
}

function entry(id: string, patch: Partial<EntradaQRCode> = {}): EntradaQRCode {
  return {
    id,
    tipoConteudo: "url",
    inputOriginal: id,
    valorQR: `https://${id}.dev`,
    favorite: false,
    tags: [],
    corFrente: "#000000",
    corFundo: "#FFFFFF",
    tamanho: 256,
    nivel: "H",
    margem: 4,
    timestamp: 1,
    ...patch,
  }
}

function withLogo(id: string, logo: string, patch: Partial<EntradaQRCode> = {}) {
  return entry(id, { habilitarCustomizacaoLogo: true, logoDataUri: logo, logoTamanhoRatio: 0.2, escavarLogo: true, ...patch })
}

function add(...entries: EntradaQRCode[]) {
  return (current: { historico: readonly EntradaQRCode[] }) => ({ ...current, historico: [...entries, ...current.historico] }) as never
}

describe("biblioteca", () => {
  it("guarda e lê de volta o histórico com as imagens", () => {
    const { storage } = fakeStorage()
    const store = createLibraryStore(() => storage)
    expect(store.update(add(withLogo("a", image("A"))))).toEqual({ status: "saved", semImagem: [], novos: [] })
    const reopened = createLibraryStore(() => storage).getSnapshot()
    expect(reopened.historico[0]).toMatchObject({ id: "a", habilitarCustomizacaoLogo: true, logoDataUri: image("A") })
  })

  it("guarda a mesma imagem uma vez só", () => {
    const { storage, size } = fakeStorage()
    const store = createLibraryStore(() => storage)
    const logo = image("A", 50_000)
    store.update(add(...Array.from({ length: 20 }, (_, index) => withLogo(`q${index}`, logo))))
    expect(size()).toBeLessThan(70_000)
    expect(createLibraryStore(() => storage).getSnapshot().historico.every((item) => item.logoDataUri === logo)).toBe(true)
  })

  it("lê o formato antigo, com a imagem dentro de cada item", () => {
    const { storage } = fakeStorage()
    storage.setItem(STORAGE_KEYS.history, JSON.stringify([withLogo("antigo", image("A"))]))
    expect(createLibraryStore(() => storage).getSnapshot().historico[0].logoDataUri).toBe(image("A"))
  })

  it("quando falta espaço, tira primeiro a imagem do item mais antigo e nunca a do favorito", () => {
    const { storage } = fakeStorage(13_000)
    const store = createLibraryStore(() => storage)
    store.update(add(withLogo("favorito", image("F", 3000), { favorite: true })))
    store.update(add(withLogo("velho", image("V", 3000))))
    store.update(add(withLogo("medio", image("M", 3000))))
    expect(store.update(add(withLogo("novo", image("N", 3000))))).toEqual({ status: "saved", semImagem: [image("V", 3000)], novos: [] })
    const { historico } = createLibraryStore(() => storage).getSnapshot()
    const logos = Object.fromEntries(historico.map((item) => [item.id, !!item.logoDataUri]))
    expect(logos).toEqual({ novo: true, medio: true, velho: false, favorito: true })
    expect(store.getSnapshot().historico.find((item) => item.id === "velho")?.logoDataUri).toBeUndefined()
  })

  it("com tudo ocupado por favoritos, quem fica sem imagem é o item novo, e isso é dito", () => {
    const { storage } = fakeStorage(13_000)
    const store = createLibraryStore(() => storage)
    const novo = image("N", 5000)
    for (const letra of ["A", "B", "C"]) {
      store.update(add(withLogo(letra, image(letra, 3000), { favorite: true })))
    }
    expect(store.update(add(withLogo("novo", image("N", 5000))))).toEqual({ status: "saved", semImagem: [novo], novos: [novo] })
    const modelo = { ...withLogo("m", image("N", 5000)), name: "Loja", createdAt: 1, updatedAt: 1 } as unknown as VisualTemplateQRCode
    expect(store.update((current) => ({ ...current, templatesVisuais: [modelo] }))).toEqual({ status: "saved", semImagem: [novo], novos: [novo] })
    const guardado = createLibraryStore(() => storage).getSnapshot()
    expect(guardado.historico.filter((item) => item.logoDataUri).map((item) => item.id)).toEqual(["C", "B", "A"])
    expect(guardado.templatesVisuais).toMatchObject([{ id: "m", logoDataUri: undefined }])
  })

  it("se nem tirar as antigas abre espaço, só o item novo fica sem imagem", () => {
    const { storage } = fakeStorage(16_000)
    const store = createLibraryStore(() => storage)
    const novo = image("N", 6000)
    for (const letra of ["A", "B", "C"]) {
      store.update(add(withLogo(letra, image(letra, 3000), { favorite: true })))
    }
    for (const letra of ["x", "y"]) {
      store.update(add(withLogo(letra, image(letra, 800))))
    }
    expect(store.update(add(withLogo("novo", novo)))).toEqual({ status: "saved", semImagem: [novo], novos: [novo] })
    const { historico } = createLibraryStore(() => storage).getSnapshot()
    expect(historico.filter((item) => item.logoDataUri).map((item) => item.id)).toEqual(["y", "x", "C", "B", "A"])
  })

  it("grava por cima, sem deixar o histórico vazio no meio", () => {
    const { storage, data } = fakeStorage()
    const apagadas: string[] = []
    const store = createLibraryStore(() => ({
      ...storage,
      removeItem: (key) => {
        if (data.has(key)) apagadas.push(key)
        storage.removeItem(key)
      },
    }))
    store.update(add(withLogo("a", image("A"))))
    store.update(add(withLogo("b", image("B"))))
    expect(apagadas).toEqual([])
    store.update((current) => ({ ...current, historico: [] }))
    expect(apagadas.sort()).toEqual([STORAGE_KEYS.history, STORAGE_KEYS.images].sort())
  })

  it("não perde o que já estava salvo quando a gravação falha", () => {
    const { storage } = fakeStorage(900)
    const store = createLibraryStore(() => storage)
    expect(store.update(add(entry("a"))).status).toBe("saved")
    const before = storage.getItem(STORAGE_KEYS.history)
    expect(store.update(add(entry("b", { inputOriginal: "x".repeat(2000) }))).status).toBe("failed")
    expect(storage.getItem(STORAGE_KEYS.history)).toBe(before)
    expect(store.getSnapshot().historico.map((item) => item.id)).toEqual(["b", "a"])
  })

  it("não apaga o que outra aba gravou", () => {
    const { storage } = fakeStorage()
    const first = createLibraryStore(() => storage)
    const second = createLibraryStore(() => storage)
    first.getSnapshot()
    second.getSnapshot()
    first.update(add(entry("aba-a")))
    second.update(add(entry("aba-b")))
    first.refresh()
    expect(first.getSnapshot().historico.map((item) => item.id)).toEqual(["aba-b", "aba-a"])
    expect(second.getSnapshot().historico.map((item) => item.id)).toEqual(["aba-b", "aba-a"])
  })

  it("avisa quem está ouvindo só quando algo muda", () => {
    const { storage } = fakeStorage()
    const store = createLibraryStore(() => storage)
    let calls = 0
    store.subscribe(() => calls++)
    store.refresh()
    store.update((current) => current)
    expect(calls).toBe(0)
    store.update(add(entry("a")))
    expect(calls).toBe(1)
  })

  it("mantém os favoritos fora do limite do histórico", () => {
    const { storage } = fakeStorage()
    const store = createLibraryStore(() => storage)
    store.update(add(entry("favorito", { favorite: true })))
    for (let index = 0; index < HISTORY_LIMIT + 6; index++) {
      store.update(add(entry(`q${index}`)))
    }
    const { historico } = createLibraryStore(() => storage).getSnapshot()
    expect(historico).toHaveLength(HISTORY_LIMIT + 1)
    expect(historico.at(-1)?.id).toBe("favorito")
  })

  it("funciona sem armazenamento", () => {
    const store = createLibraryStore(() => null)
    expect(store.update(add(entry("a"))).status).toBe("failed")
    expect(store.getSnapshot().historico).toHaveLength(1)
  })
})

describe("tipos visíveis", () => {
  it("troca o conjunto padrão antigo pelo novo, mas respeita escolhas", () => {
    const { storage } = fakeStorage()
    storage.setItem(STORAGE_KEYS.visibleTypes, JSON.stringify(LEGACY_DEFAULT_VISIBLE_TYPES))
    expect(createLibraryStore(() => storage).getSnapshot().tiposVisiveis).toEqual(DEFAULT_VISIBLE_TYPES)
    storage.setItem(STORAGE_KEYS.visibleTypes, JSON.stringify(["url", "pix"]))
    expect(createLibraryStore(() => storage).getSnapshot().tiposVisiveis).toEqual(["url", "pix"])
  })

  it("respeita quem escolheu exatamente os dez antigos na versão nova", () => {
    const { storage } = fakeStorage()
    const store = createLibraryStore(() => storage)
    store.update((current) => ({ ...current, tiposVisiveis: LEGACY_DEFAULT_VISIBLE_TYPES }))
    expect(createLibraryStore(() => storage).getSnapshot().tiposVisiveis).toEqual(LEGACY_DEFAULT_VISIBLE_TYPES)
  })
})

describe("modelos", () => {
  it("compartilham a imagem com o histórico", () => {
    const { storage, data } = fakeStorage()
    const store = createLibraryStore(() => storage)
    const template: VisualTemplateQRCode = {
      id: "m",
      name: "Loja",
      createdAt: 1,
      updatedAt: 1,
      corFrente: "#000000",
      corFundo: "#ffffff",
      tamanho: 512,
      nivel: "H",
      margem: 4,
      habilitarCustomizacaoLogo: true,
      logoDataUri: image("A"),
      habilitarCustomizacaoFundo: false,
      habilitarCustomizacaoFrame: false,
    }
    store.update(add(withLogo("a", image("A"))))
    store.update((current) => ({ ...current, templatesVisuais: [template] }))
    expect(Object.keys(JSON.parse(data.get(STORAGE_KEYS.images) ?? "{}"))).toEqual([imageRef(image("A"))])
    expect(createLibraryStore(() => storage).getSnapshot().templatesVisuais[0].logoDataUri).toBe(image("A"))
  })
})
