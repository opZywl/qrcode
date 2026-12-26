import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createEngine } from "./engine"

const after = <T>(ms: number, value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), ms))

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe("leitor completo, que chega pela rede", () => {
  it("baixa uma vez só, mesmo com vários pedidos", async () => {
    const open = vi.fn(() => after(300, "motor"))
    const engine = createEngine(open)
    void engine.load()
    const first = engine.within(1000)
    const second = engine.within(1000)
    await vi.advanceTimersByTimeAsync(300)
    expect([await first, await second, engine.peek()]).toEqual(["motor", "motor", "motor"])
    expect(open).toHaveBeenCalledOnce()
  })

  it("não segura quem espera além do limite, e o download continua", async () => {
    const engine = createEngine(() => after(8000, "motor"))
    const early = engine.within(1000)
    await vi.advanceTimersByTimeAsync(1000)
    expect(await early).toBeNull()
    await vi.advanceTimersByTimeAsync(7000)
    expect(engine.peek()).toBe("motor")
    expect(await engine.within(0)).toBe("motor")
  })

  it("responde na hora quando a rede falha e tenta de novo depois de uma pausa", async () => {
    const open = vi.fn<() => Promise<string>>().mockRejectedValueOnce(new Error("sem rede")).mockResolvedValue("motor")
    const engine = createEngine(open, 5000)
    expect(await engine.within(1000)).toBeNull()
    expect(await engine.within(1000)).toBeNull()
    expect(open).toHaveBeenCalledOnce()
    await vi.advanceTimersByTimeAsync(5000)
    expect(await engine.within(1000)).toBe("motor")
    expect(open).toHaveBeenCalledTimes(2)
  })
})
