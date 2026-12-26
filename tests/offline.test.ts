import { readFileSync } from "node:fs"
import path from "node:path"
import { beforeEach, describe, expect, it, vi } from "vitest"

const CODE = readFileSync(path.resolve(import.meta.dirname, "../workers/offline.js"), "utf8")
const ORIGIN = "https://site.teste"
const CHUNK = "/_next/static/chunks/a.js"
const OTHER_CHUNK = "/_next/static/chunks/b.js"
const ICON = "/icon-192.png"

class FakeCache {
  items = new Map<string, Response>()
  async match(key: string) {
    return this.items.get(key)?.clone()
  }
  async put(key: string, response: Response) {
    this.items.set(key, response)
  }
}

class FakeCaches {
  stores = new Map<string, FakeCache>()
  async open(name: string) {
    const store = this.stores.get(name) ?? new FakeCache()
    this.stores.set(name, store)
    return store
  }
  async keys() {
    return [...this.stores.keys()]
  }
  async delete(name: string) {
    return this.stores.delete(name)
  }
  async match(key: string, { cacheName }: { cacheName?: string } = {}) {
    if (cacheName) {
      return this.stores.get(cacheName)?.match(key)
    }
    for (const store of this.stores.values()) {
      const found = await store.match(key)
      if (found) {
        return found
      }
    }
    return undefined
  }
}

let stores: FakeCaches
let network: ReturnType<typeof vi.fn<(input: string | Request) => Promise<Response>>>

const page = (...files: string[]) => `<html>${files.map((file) => `<script src="${file}"></script>`).join("")}</html>`

function serve(pages: Record<string, string>) {
  network.mockImplementation(async (input) => {
    const { pathname } = new URL(typeof input === "string" ? input : input.url, ORIGIN)
    return pathname in pages ? new Response(pages[pathname]) : new Response("", { status: 404 })
  })
}

function start(version: string, files: string[], hostname = "site.teste") {
  const pending: Promise<unknown>[] = []
  const handlers = new Map<string, (event: unknown) => void>()
  const scope = {
    location: { origin: ORIGIN, hostname },
    addEventListener: (name: string, handler: (event: unknown) => void) => handlers.set(name, handler),
    skipWaiting: vi.fn(async () => undefined),
    clients: { claim: vi.fn(async () => undefined) },
  }
  new Function("self", "caches", "fetch", "VERSION", "FILES", CODE)(scope, stores, network, version, files)

  const life = async (name: "install" | "activate") => {
    let work: Promise<unknown> = Promise.resolve()
    handlers.get(name)?.({ waitUntil: (promise: Promise<unknown>) => (work = promise) })
    await work
  }
  const ask = async (target: string, init: { method?: string; mode?: string; body?: FormData } = {}) => {
    let answer: Promise<Response> | undefined
    const { method = "GET", mode = "cors", body } = init
    const request = { url: new URL(target, ORIGIN).href, method, mode, formData: async () => body }
    handlers.get("fetch")?.({ request, respondWith: (value: Promise<Response>) => (answer = value), waitUntil: (promise: Promise<unknown>) => pending.push(promise) })
    return answer
  }
  return { scope, life, ask, settled: () => Promise.allSettled(pending) }
}

beforeEach(() => {
  vi.useRealTimers()
  stores = new FakeCaches()
  network = vi.fn()
})

describe("cópia para usar sem internet", () => {
  it("guarda a página e os arquivos dela, e abre os dois sem rede", async () => {
    serve({ "/": page(CHUNK), [CHUNK]: "codigo", [ICON]: "icone" })
    const worker = start("1", [CHUNK, ICON])
    await worker.life("install")
    await worker.life("activate")
    network.mockRejectedValue(new TypeError("sem rede"))
    expect(await (await worker.ask("/?tipo=pix", { mode: "navigate" }))?.text()).toBe(page(CHUNK))
    expect(await (await worker.ask(CHUNK))?.text()).toBe("codigo")
    expect(await (await worker.ask(ICON))?.text()).toBe("icone")
  })

  it("com rede, entrega a página nova", async () => {
    serve({ "/": page(CHUNK), [CHUNK]: "codigo" })
    const worker = start("1", [CHUNK])
    await worker.life("install")
    serve({ "/": page(OTHER_CHUNK) })
    expect(await (await worker.ask("/", { mode: "navigate" }))?.text()).toBe(page(OTHER_CHUNK))
  })

  it("usa a cópia quando o servidor falha ou demora demais", async () => {
    serve({ "/": page(CHUNK), [CHUNK]: "codigo" })
    const worker = start("1", [CHUNK])
    await worker.life("install")
    network.mockResolvedValue(new Response("fora do ar", { status: 503 }))
    expect(await (await worker.ask("/", { mode: "navigate" }))?.text()).toBe(page(CHUNK))

    vi.useFakeTimers()
    network.mockReturnValue(new Promise(() => undefined))
    const answer = worker.ask("/", { mode: "navigate" })
    await vi.advanceTimersByTimeAsync(4000)
    expect(await (await answer)?.text()).toBe(page(CHUNK))
  })

  it("não guarda nada se a página já é de outra versão", async () => {
    serve({ "/": page(CHUNK, OTHER_CHUNK), [CHUNK]: "codigo" })
    const worker = start("1", [CHUNK])
    await expect(worker.life("install")).rejects.toThrow()
    expect(await stores.keys()).toEqual([])
    expect(worker.scope.skipWaiting).not.toHaveBeenCalled()
  })

  it("não guarda nada se um arquivo não baixa", async () => {
    serve({ "/": page(CHUNK), [CHUNK]: "codigo" })
    await expect(start("1", [CHUNK, ICON]).life("install")).rejects.toThrow()
    expect(await stores.keys()).toEqual([])
  })

  it("não guarda a página de uma rede que responde no lugar do site", async () => {
    const portal = () => new Response("<html>Aceite os termos</html>", { headers: { "Content-Type": "text/html" } })
    network.mockImplementation(async () => portal())
    await expect(start("1", [CHUNK]).life("install")).rejects.toThrow()
    network.mockImplementation(async (input) => (input === "/" ? new Response(page(CHUNK)) : portal()))
    await expect(start("1", [CHUNK]).life("install")).rejects.toThrow()
    expect(await stores.keys()).toEqual([])
  })

  it("usa a rede quando o navegador não abre os arquivos guardados", async () => {
    serve({ "/": page(CHUNK), [CHUNK]: "codigo" })
    const worker = start("1", [CHUNK])
    vi.spyOn(stores, "match").mockRejectedValue(new Error("disco"))
    vi.spyOn(stores, "open").mockRejectedValue(new Error("disco"))
    vi.spyOn(stores, "delete").mockRejectedValue(new Error("disco"))
    expect(await (await worker.ask(CHUNK))?.text()).toBe("codigo")
    expect(await (await worker.ask("/", { mode: "navigate" }))?.text()).toBe(page(CHUNK))
  })

  it("refaz a cópia que o navegador perdeu na próxima visita com internet", async () => {
    serve({ "/": page(CHUNK), [CHUNK]: "codigo" })
    const worker = start("1", [CHUNK])
    await worker.life("install")
    await stores.delete("qrcode-1")
    await worker.ask("/", { mode: "navigate" })
    await worker.settled()
    network.mockRejectedValue(new TypeError("sem rede"))
    expect(await (await worker.ask("/", { mode: "navigate" }))?.text()).toBe(page(CHUNK))
  })

  it("termina a cópia que o navegador deixou pela metade ao fechar", async () => {
    const pages = { "/": page(CHUNK), [CHUNK]: "codigo", [ICON]: "icone" }
    serve(pages)
    const closed = start("1", [CHUNK, ICON])
    const answered = network.getMockImplementation()
    network.mockImplementation(async (input) => (input === ICON ? new Promise(() => undefined) : (answered?.(input) as Promise<Response>)))
    await closed.ask("/", { mode: "navigate" })
    await vi.waitFor(async () => expect(await stores.match(CHUNK)).toBeDefined())

    serve(pages)
    const worker = start("1", [CHUNK, ICON])
    await worker.ask("/", { mode: "navigate" })
    await worker.settled()
    network.mockRejectedValue(new TypeError("sem rede"))
    expect(await (await worker.ask("/", { mode: "navigate" }))?.text()).toBe(page(CHUNK))
    expect(await (await worker.ask(ICON))?.text()).toBe("icone")
  })

  it("no computador de quem desenvolve, espera o servidor que demora", async () => {
    serve({ "/": page(CHUNK), [CHUNK]: "codigo" })
    const worker = start("1", [CHUNK], "localhost")
    await worker.life("install")
    vi.useFakeTimers()
    network.mockImplementation(() => new Promise((resolve) => setTimeout(() => resolve(new Response("outro projeto")), 9000)))
    const answer = worker.ask("/", { mode: "navigate" })
    await vi.advanceTimersByTimeAsync(9000)
    expect(await (await answer)?.text()).toBe("outro projeto")
  })

  it("na versão nova, baixa só o que mudou e mantém a anterior para as abas abertas", async () => {
    serve({ "/": page(CHUNK), [CHUNK]: "codigo", [OTHER_CHUNK]: "novo" })
    for (const [version, files] of [["1", [CHUNK]], ["2", [CHUNK]], ["3", [CHUNK, OTHER_CHUNK]]] as const) {
      network.mockClear()
      const worker = start(version, [...files])
      await worker.life("install")
      await worker.life("activate")
    }
    expect(network.mock.calls.map(([input]) => input)).toEqual(["/", OTHER_CHUNK])
    expect(await stores.keys()).toEqual(["qrcode-2", "qrcode-3"])
  })

  it("com duas versões guardadas, usa os ícones e o manifesto da mais nova", async () => {
    for (const version of ["1", "2"]) {
      serve({ "/": page(CHUNK), [CHUNK]: "codigo", [ICON]: `icone ${version}` })
      await start(version, [CHUNK, ICON]).life("install")
    }
    network.mockRejectedValue(new TypeError("sem rede"))
    expect(await (await start("2", [CHUNK, ICON]).ask(ICON))?.text()).toBe("icone 2")
  })

  it("com rede, pega os ícones e o manifesto do servidor, e usa a cópia quando ele falha", async () => {
    serve({ "/": page(CHUNK), [CHUNK]: "codigo", [ICON]: "icone" })
    const worker = start("1", [CHUNK, ICON])
    await worker.life("install")
    serve({ [ICON]: "icone de outro projeto" })
    expect(await (await worker.ask(ICON))?.text()).toBe("icone de outro projeto")
    serve({})
    expect(await (await worker.ask(ICON))?.text()).toBe("icone")
  })

  it("não se mete em outros endereços", async () => {
    const worker = start("1", [CHUNK])
    expect(await worker.ask("/app?i=1&a=b", { mode: "navigate" })).toBeUndefined()
    expect(await worker.ask("/api/qr-events", { method: "POST" })).toBeUndefined()
    expect(await worker.ask("https://outro.teste/x.js")).toBeUndefined()
  })
})

describe("compartilhar com o aplicativo", () => {
  const photos = (name: string, total = 1) => Array.from({ length: total }, (_, index) => new File([`${name} ${index}`], "foto.png", { type: "image/png" }))
  const share = async (fields: Record<string, string | File[]>) => {
    const body = new FormData()
    Object.entries(fields).forEach(([name, value]) => [value].flat().forEach((item) => body.append(name, item)))
    vi.spyOn(Response, "redirect").mockImplementation((url, status) => new Response(null, { status, headers: { Location: String(url) } }))
    const answer = await start("1", []).ask("/compartilhar", { method: "POST", mode: "navigate", body })
    const saved = [...(await stores.open("/recebido")).items.values()]
    return { answer, saved, texts: await Promise.all(saved.map((item) => item.clone().text())) }
  }

  it("guarda a imagem no aparelho e abre o leitor", async () => {
    const { answer, saved, texts } = await share({ imagem: photos("foto"), texto: "legenda" })
    expect(answer?.status).toBe(303)
    expect(answer?.headers.get("Location")).toBe("/?abrir=leitor&recebido=imagem")
    expect(saved[0].headers.get("Content-Type")).toBe("image/png")
    expect(texts).toEqual(["foto 0"])
    expect(network).not.toHaveBeenCalled()
  })

  it("guarda até dez imagens, na ordem em que vieram, no lugar das que sobraram", async () => {
    expect((await share({ imagem: photos("velha", 12) })).texts).toEqual(Array.from({ length: 10 }, (_, index) => `velha ${index}`))
    expect((await share({ imagem: photos("nova", 2) })).texts).toEqual(["nova 0", "nova 1"])
  })

  it("prefere o link ao texto e ao título", async () => {
    const { answer, texts } = await share({ titulo: "Título", texto: "Texto", link: "https://lucas-lima.xyz" })
    expect(answer?.headers.get("Location")).toBe("/?recebido=texto")
    expect(texts).toEqual(["https://lucas-lima.xyz"])
  })

  it("abre o leitor vazio quando não há espaço para guardar a imagem", async () => {
    vi.spyOn(FakeCache.prototype, "put").mockRejectedValueOnce(new DOMException("cheio", "QuotaExceededError"))
    const { answer } = await share({ imagem: photos("foto") })
    expect(answer?.headers.get("Location")).toBe("/?abrir=leitor")
  })

  it("apaga na visita seguinte o que a página não chegou a abrir", async () => {
    await share({ texto: "segredo" })
    serve({ "/": page(CHUNK) })
    await start("1", [CHUNK]).ask("/", { mode: "navigate" })
    expect(await stores.keys()).not.toContain("/recebido")
  })

  it("volta para a página inicial se não veio nada", async () => {
    const { answer, saved } = await share({ texto: "  " })
    expect(answer?.headers.get("Location")).toBe("/")
    expect(saved).toEqual([])
  })
})
