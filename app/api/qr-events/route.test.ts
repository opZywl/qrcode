import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { NextRequest } from "next/server"
import { buildQrEventPayload } from "@/lib/qr/monitoring"

const pending: (() => Promise<void>)[] = []

vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (task: () => Promise<void>) => {
    pending.push(task)
  },
}))

const WEBHOOK = `https://discord.com/api/webhooks/${"1".repeat(18)}/${"endereco-inventado-".repeat(3)}`
const SITE = "https://site.example"

const EVENT = buildQrEventPayload(
  {
    id: "1",
    tipoConteudo: "url",
    inputOriginal: "https://loja.example/privado",
    valorQR: "https://loja.example/privado",
    corFrente: "#000000",
    corFundo: "#FFFFFF",
    tamanho: 256,
    nivel: "H",
    margem: 4,
    timestamp: 0,
  },
  "pt",
  "mobile",
)

interface CallOptions {
  body?: BodyInit
  headers?: Record<string, string>
  ip?: string
}

function request({ body = JSON.stringify(EVENT), headers = {}, ip = "203.0.113.1" }: CallOptions = {}) {
  const init = {
    method: "POST",
    body,
    duplex: "half" as const,
    headers: { host: "site.example", origin: SITE, "content-type": "application/json", "x-real-ip": ip, ...headers },
  }
  return new NextRequest(`${SITE}/api/qr-events`, init)
}

describe("rota de monitoramento", () => {
  const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => new Response(null, { status: 204 }))
  let post: (request: NextRequest) => Promise<Response>

  beforeEach(async () => {
    pending.length = 0
    fetchMock.mockClear()
    vi.stubGlobal("fetch", fetchMock)
    vi.stubEnv("DISCORD_WEBHOOK_URL", WEBHOOK)
    vi.resetModules()
    post = (await import("./route")).POST
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it("recusa pedido de outra origem com 403", async () => {
    expect((await post(request({ headers: { origin: "https://outro.example" } }))).status).toBe(403)
    expect((await post(request({ headers: { "sec-fetch-site": "cross-site" } }))).status).toBe(403)
    expect((await post(request({ headers: { origin: "" } }))).status).toBe(403)
  })

  it("aceita o próprio site atrás de um servidor que troca o Host", async () => {
    expect((await post(request({ headers: { host: "127.0.0.1:3000", "sec-fetch-site": "same-origin" } }))).status).toBe(204)
    expect((await post(request({ headers: { host: "127.0.0.1:3000" } }))).status).toBe(403)
  })

  it("recusa corpo que não é JSON declarado com 415", async () => {
    expect((await post(request({ headers: { "content-type": "text/plain" } }))).status).toBe(415)
  })

  it("recusa pelo tamanho declarado com 413", async () => {
    expect((await post(request({ headers: { "content-length": "4097" } }))).status).toBe(413)
  })

  it("para de ler o corpo assim que passa de 4 KB", async () => {
    let chunks = 0
    let cancelled = false
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        chunks += 1
        if (chunks > 1000) {
          controller.close()
          return
        }
        controller.enqueue(new Uint8Array(1024).fill(32))
      },
      cancel() {
        cancelled = true
      },
    })
    expect((await post(request({ body }))).status).toBe(413)
    expect(chunks).toBeLessThan(20)
    await vi.waitFor(() => expect(cancelled).toBe(true))
  })

  it("junta o corpo que chega em dois pedaços", async () => {
    const bytes = new TextEncoder().encode(JSON.stringify(EVENT))
    const cut = Math.floor(bytes.length / 2)
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, cut))
        controller.enqueue(bytes.slice(cut))
        controller.close()
      },
    })
    expect((await post(request({ body }))).status).toBe(204)
    await pending[0]()
    expect(String(fetchMock.mock.calls[0][1].body)).toContain("loja.example (")
  })

  it("nunca leva texto livre para o Discord", async () => {
    for (const dominio of ["Ligue para nós", "[Abrir](https://evil.example)", "@everyone", "loja.example\n@here", `${"a".repeat(260)}.example`]) {
      expect((await post(request({ body: JSON.stringify({ ...EVENT, dominio }) }))).status, dominio).toBe(400)
    }
    expect((await post(request({ body: JSON.stringify({ ...EVENT, resumo: "Ligue para nós" }) }))).status).toBe(204)
    await pending[0]()
    expect(String(fetchMock.mock.calls[0][1].body)).not.toContain("Ligue")
  })

  it("recusa JSON quebrado, vazio ou fora do formato com 400", async () => {
    expect((await post(request({ body: "{" }))).status).toBe(400)
    expect((await post(request({ body: "" }))).status).toBe(400)
    expect((await post(request({ body: "{}" }))).status).toBe(400)
    expect((await post(request({ body: JSON.stringify({ ...EVENT, textoMoldura: "[Abrir](https://evil.example)" }) }))).status).toBe(400)
  })

  it("responde 204 e não envia nada sem webhook", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_URL", "")
    expect((await post(request())).status).toBe(204)
    expect(pending).toHaveLength(0)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("envia o resumo ao Discord depois de responder", async () => {
    expect((await post(request({ headers: { "x-vercel-ip-country": "BR" } }))).status).toBe(204)
    expect(fetchMock).not.toHaveBeenCalled()
    await pending[0]()
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe(WEBHOOK)
    expect(String(init.body)).toContain("BR • Mobile • PT")
    expect(String(init.body)).toContain("loja.example (")
    expect(String(init.body)).not.toContain("privado")
  })

  it("limita os envios por endereço com 429 e não prende os outros", async () => {
    for (let index = 0; index < 10; index++) {
      expect((await post(request())).status).toBe(204)
    }
    const blocked = await post(request())
    expect(blocked.status).toBe(429)
    expect(blocked.headers.get("retry-after")).toBe("60")
    expect((await post(request({ ip: "203.0.113.2" }))).status).toBe(204)
    expect(pending).toHaveLength(11)
  })
})
