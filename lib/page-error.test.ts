import { describe, expect, it } from "vitest"
import { isLoadFailure } from "./page-error"

describe("falha ao baixar parte do site", () => {
  it("é reconhecida pelo nome ou pela mensagem", () => {
    expect(isLoadFailure({ name: "ChunkLoadError" })).toBe(true)
    expect(isLoadFailure(new Error("Failed to load chunk /_next/static/chunks/a.js"))).toBe(true)
    expect(isLoadFailure(new TypeError("Failed to fetch dynamically imported module: a.js"))).toBe(true)
    expect(isLoadFailure(new Error("x is not a function"))).toBe(false)
  })
})
