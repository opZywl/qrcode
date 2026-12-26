import { describe, expect, it } from "vitest"
import { pickLanguage } from "./i18n"

describe("idioma da página", () => {
  it("prefere o idioma salvo", () => {
    expect(pickLanguage("es", ["en-US"])).toBe("es")
  })

  it("usa o primeiro idioma do navegador que o site tem", () => {
    expect(pickLanguage(null, ["fr-FR", "EN-us", "es"])).toBe("en")
    expect(pickLanguage("xx", ["es-MX"])).toBe("es")
    expect(pickLanguage(null, ["pt-PT", "en"])).toBe("pt")
  })

  it("mostra inglês para quem usa outro idioma", () => {
    expect(pickLanguage(null, ["fr", "de"])).toBe("en")
  })

  it("cai no português quando o navegador não informa nada", () => {
    expect(pickLanguage(null, [])).toBe("pt")
    expect(pickLanguage(null, [""])).toBe("pt")
  })
})
