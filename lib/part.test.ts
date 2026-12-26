import { describe, expect, it, vi } from "vitest"
import { createPart } from "./part"

describe("parte carregada depois", () => {
  it("carrega uma vez só e avisa quem está esperando", async () => {
    const load = vi.fn(async () => "pronta")
    const part = createPart(load)
    const listener = vi.fn()
    part.subscribe(listener)
    expect(part.peek()).toBeNull()
    await Promise.all([part.prepare(), part.prepare()])
    expect(await part.prepare()).toBe("pronta")
    expect(load).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalledTimes(1)
    expect(part.peek()).toBe("pronta")
  })

  it("tenta de novo depois de uma falha", async () => {
    const load = vi.fn<() => Promise<string>>().mockRejectedValueOnce(new Error("sem internet")).mockResolvedValueOnce("pronta")
    const part = createPart(load)
    await expect(part.prepare()).rejects.toThrow("sem internet")
    expect(part.peek()).toBeNull()
    expect(await part.prepare()).toBe("pronta")
  })

  it("para de avisar quem saiu", async () => {
    const part = createPart(async () => "pronta")
    const listener = vi.fn()
    part.subscribe(listener)()
    await part.prepare()
    expect(listener).not.toHaveBeenCalled()
  })
})
