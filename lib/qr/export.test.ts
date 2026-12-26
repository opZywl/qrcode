import { describe, expect, it } from "vitest"
import { exportFileName } from "./export"
import { CONTENT_TYPES } from "./types"

describe("nome do arquivo", () => {
  it("leva o tipo, a data e a hora", () => {
    expect(exportFileName("pix", "png", new Date(2026, 11, 5, 8, 7, 9))).toBe("qrcode-pix_2026-12-05_08-07-09.png")
    expect(exportFileName("url", "svg", new Date(2026, 0, 31, 23, 59, 0))).toBe("qrcode-link_2026-01-31_23-59-00.svg")
  })

  it("nunca tem espaço nem acento", () => {
    for (const tipo of CONTENT_TYPES) {
      expect(exportFileName(tipo, "png", new Date())).toMatch(/^[a-z0-9_.-]+$/)
    }
  })
})
