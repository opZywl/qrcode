import { afterEach, describe, expect, it, vi } from "vitest"
import { createQrReader, ReaderUnavailableError, type ReaderAnswer, type ReaderRequest } from "./reader"
import type { ScanRead } from "./scan-text"
import { WHITE, blank } from "./test-pixels"

const READ: ScanRead = { text: "lido", legible: true, bytes: 4 }

class FakeWorker extends EventTarget {
  sent: { request: ReaderRequest; transfer: Transferable[] }[] = []
  terminated = false

  postMessage(request: ReaderRequest, transfer: Transferable[]) {
    this.sent.push({ request, transfer })
  }

  terminate() {
    this.terminated = true
  }

  answer(data: ReaderAnswer) {
    this.dispatchEvent(new MessageEvent("message", { data }))
  }
}

function setup() {
  const workers: FakeWorker[] = []
  const reader = createQrReader(() => {
    const worker = new FakeWorker()
    workers.push(worker)
    return worker as unknown as Worker
  })
  return { reader, workers }
}

const task = () => ({ kind: "pixels" as const, image: blank(2, 2, WHITE) })

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe("leitor em outro processo", () => {
  it("só abre o processo no primeiro pedido e usa o mesmo nos seguintes", () => {
    const { reader, workers } = setup()
    expect(workers).toHaveLength(0)
    void reader.read(task())
    void reader.read(task())
    expect(workers).toHaveLength(1)
    expect(workers[0].sent.map(({ request }) => request.id)).toEqual([1, 2])
  })

  it("entrega cada resposta a quem pediu, mesmo fora de ordem", async () => {
    const { reader, workers } = setup()
    const first = reader.read(task())
    const second = reader.read(task())
    workers[0].answer({ id: 2, read: READ })
    workers[0].answer({ id: 1, read: null })
    expect(await second).toBe(READ)
    expect(await first).toBeNull()
  })

  it.each(["pixels", "frame", "photo"] as const)("passa os pontos sem copiar (%s)", (kind) => {
    const { reader, workers } = setup()
    const { image } = task()
    void reader.read({ kind, image })
    expect(workers[0].sent[0].transfer).toEqual([image.data.buffer])
  })

  it.each(["frame", "photo"] as const)("passa a imagem pronta sem copiar (%s)", (kind) => {
    const { reader, workers } = setup()
    const image = { width: 2, height: 2, close: () => undefined } as ImageBitmap
    void reader.read({ kind, image })
    expect(workers[0].sent[0].transfer).toEqual([image])
  })

  it("manda o arquivo da foto inteiro, sem abrir na tela", () => {
    const { reader, workers } = setup()
    const image = new Blob(["foto"])
    void reader.read({ kind: "photo", image })
    expect(workers[0].sent[0]).toMatchObject({ request: { kind: "photo", image }, transfer: [] })
  })

  it("avisa quando a leitura falha, sem derrubar o processo", async () => {
    const { reader, workers } = setup()
    const read = reader.read(task())
    workers[0].answer({ id: 1, failed: true })
    await expect(read).rejects.toThrow("reader")
    expect(workers[0].terminated).toBe(false)
  })

  it("rejeita o que estava esperando se o processo quebra e abre outro depois", async () => {
    const { reader, workers } = setup()
    const read = reader.read(task())
    const event = new Event("error", { cancelable: true })
    workers[0].dispatchEvent(event)
    await expect(read).rejects.toBeInstanceOf(ReaderUnavailableError)
    expect(event.defaultPrevented).toBe(true)
    expect(workers[0].terminated).toBe(true)
    const again = reader.read(task())
    expect(workers).toHaveLength(2)
    workers[1].answer({ id: 2, read: READ })
    expect(await again).toBe(READ)
  })

  it("rejeita quando o navegador não deixa abrir o processo", async () => {
    const reader = createQrReader(() => {
      throw new Error("bloqueado")
    })
    await expect(reader.read(task())).rejects.toBeInstanceOf(ReaderUnavailableError)
  })

  it("desiste no limite de tempo e encerra o processo", async () => {
    vi.useFakeTimers()
    const { reader, workers } = setup()
    void reader.read(task())
    workers[0].answer({ id: 1, read: null })
    const read = reader.read(task(), 1000)
    await vi.advanceTimersByTimeAsync(999)
    expect(workers[0].terminated).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(await read).toBeNull()
    expect(workers[0].terminated).toBe(true)
  })

  it("no limite de tempo, avisa se o leitor nem chegou a carregar", async () => {
    vi.useFakeTimers()
    const { reader } = setup()
    const read = expect(reader.read(task(), 1000)).rejects.toBeInstanceOf(ReaderUnavailableError)
    await vi.advanceTimersByTimeAsync(1000)
    await read
  })

  it("cancelar enquanto o leitor carrega não joga o download fora", async () => {
    const { reader, workers } = setup()
    const first = reader.read(task())
    reader.cancel()
    expect(await first).toBeNull()
    const second = reader.read(task())
    workers[0].answer({ id: 1, read: null })
    workers[0].answer({ id: 2, read: READ })
    expect(await second).toBe(READ)
    expect(workers).toHaveLength(1)
    expect(workers[0].terminated).toBe(false)
  })

  it("não encerra depois de responder dentro do tempo", async () => {
    vi.useFakeTimers()
    const { reader, workers } = setup()
    const read = reader.read(task(), 1000)
    workers[0].answer({ id: 1, read: READ })
    expect(await read).toBe(READ)
    await vi.advanceTimersByTimeAsync(5000)
    expect(workers[0].terminated).toBe(false)
  })

  it("cancelar só encerra se houver leitura em andamento", async () => {
    const { reader, workers } = setup()
    const first = reader.read(task())
    workers[0].answer({ id: 1, read: READ })
    await first
    reader.cancel()
    expect(workers[0].terminated).toBe(false)
    const second = reader.read(task())
    reader.cancel()
    expect(await second).toBeNull()
    expect(workers[0].terminated).toBe(true)
  })

  it("fechar encerra sempre", async () => {
    const { reader, workers } = setup()
    const read = reader.read(task())
    reader.close()
    expect(await read).toBeNull()
    expect(workers[0].terminated).toBe(true)
  })
})
