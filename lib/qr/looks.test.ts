import { describe, expect, it } from "vitest"
import { colorIssue, contrastRatio } from "./color"
import { READY_LOOKS, lookColors, lookShapes, usesColors, usesLook } from "./looks"
import { DEFAULT_APPEARANCE } from "./types"

describe("visuais prontos", () => {
  it("todos têm contraste de sobra para a leitura", () => {
    for (const look of READY_LOOKS) {
      expect(colorIssue(look.corFrente, look.corFundo), look.id).toBeNull()
      expect(contrastRatio(look.corFrente, look.corFundo), look.id).toBeGreaterThan(7)
      expect(contrastRatio(look.corCantos || look.corFrente, look.corFundo), look.id).toBeGreaterThan(4)
    }
  })

  it("não repete visual nem cor sem necessidade", () => {
    expect(new Set(READY_LOOKS.map((look) => look.id)).size).toBe(READY_LOOKS.length)
    expect(new Set(READY_LOOKS.map((look) => look.nome.pt)).size).toBe(READY_LOOKS.length)
  })

  it("o primeiro é o visual com que a página abre", () => {
    expect(usesLook(DEFAULT_APPEARANCE, READY_LOOKS[0])).toBe(true)
    expect(READY_LOOKS.filter((look) => usesLook(DEFAULT_APPEARANCE, look))).toHaveLength(1)
  })

  it("reconhece o visual em uso, mesmo com a cor dos cantos escrita por extenso", () => {
    const [first] = READY_LOOKS
    const written = { ...DEFAULT_APPEARANCE, corFrente: "#000", corCantos: "#000000" }
    expect(usesColors(written, first)).toBe(true)
    expect(usesLook({ ...written, formatoPontos: "dots" }, first)).toBe(false)
  })

  it("separa cor de formato", () => {
    const look = READY_LOOKS[3]
    expect(lookColors(look)).toEqual({ corFrente: look.corFrente, corFundo: look.corFundo, corCantos: look.corCantos })
    expect(lookShapes(look)).toEqual({ formatoPontos: look.formatoPontos, formatoCantos: look.formatoCantos })
  })
})
