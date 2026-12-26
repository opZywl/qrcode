import { describe, expect, it } from "vitest"
import { preferredLanguage } from "./preferred-language"

describe("preferredLanguage", () => {
  it("escolhe pela preferência do navegador", () => {
    expect(preferredLanguage("pt-BR,pt;q=0.9,en;q=0.8")).toBe("pt")
    expect(preferredLanguage("en;q=0.5, es-MX;q=0.9")).toBe("es")
    expect(preferredLanguage("fr-FR,fr;q=0.9,es;q=0.4,en;q=0.7")).toBe("en")
    expect(preferredLanguage("pt;q=0,en")).toBe("en")
  })

  it("usa inglês para idioma sem tradução e português sem cabeçalho", () => {
    expect(preferredLanguage("de-DE")).toBe("en")
    expect(preferredLanguage(null)).toBe("pt")
    expect(preferredLanguage("*")).toBe("pt")
  })
})
