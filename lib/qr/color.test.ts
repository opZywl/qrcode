import { describe, expect, it } from "vitest"
import { colorIssue, contrastRatio, normalizeHex, photoVeil, sameColor } from "./color"

describe("cores", () => {
  it("normaliza códigos de cor", () => {
    expect(normalizeHex(" FF0000 ")).toBe("#ff0000")
    expect(normalizeHex("#0aF")).toBe("#00aaff")
    expect(normalizeHex("vermelho")).toBeNull()
    expect(sameColor("#FFFFFF", "#ffffff")).toBe(true)
  })

  it("mede o contraste e avisa o que atrapalha a leitura", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21)
    expect(colorIssue("#000000", "#ffffff")).toBeNull()
    expect(colorIssue("#ffffff", "#ffffff")).toBe("invisible")
    expect(colorIssue("#ffff00", "#ffffff")).toBe("invisible")
    expect(colorIssue("#999999", "#ffffff")).toBe("lowContrast")
    expect(colorIssue("#ffffff", "#000000")).toBe("inverted")
  })
})

describe("véu da foto de fundo", () => {
  it("só clareia o necessário", () => {
    expect(photoVeil("#000000", "#ffffff", { darkest: 230, lightest: 255 })).toBe(0)
    const dark = photoVeil("#000000", "#ffffff", { darkest: 10, lightest: 240 })
    const medium = photoVeil("#000000", "#ffffff", { darkest: 100, lightest: 240 })
    expect(dark).toBeGreaterThan(medium)
    expect(dark).toBeLessThanOrEqual(0.9)
  })

  it("escurece a foto quando as cores estão invertidas", () => {
    expect(photoVeil("#ffffff", "#000000", { darkest: 10, lightest: 250 })).toBeGreaterThan(0.5)
  })
})
