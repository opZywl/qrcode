import { describe, expect, it } from "vitest"
import { appearanceFrom, isDefaultAppearance, sameVisual, visualFrom } from "./look"
import { DEFAULT_APPEARANCE } from "./types"

describe("aparência", () => {
  it("só leva para o histórico o que está ligado", () => {
    const visual = visualFrom({ ...DEFAULT_APPEARANCE, logoDataUri: "data:image/png;base64,AAAA", habilitarCustomizacaoLogo: false })
    expect(visual.habilitarCustomizacaoLogo).toBe(false)
    expect(visual.logoDataUri).toBeUndefined()
  })

  it("vai e volta sem mudar", () => {
    const appearance = {
      ...DEFAULT_APPEARANCE,
      corFrente: "#123456",
      tamanho: 700,
      logoDataUri: "data:image/png;base64,AAAA",
      habilitarCustomizacaoLogo: true,
      logoTamanhoRatio: 0.15,
      escavarLogo: false,
      tipoFrameSelecionado: "textBottom" as const,
      textoFrame: "Cardápio",
      habilitarCustomizacaoFrame: true,
    }
    expect(appearanceFrom(visualFrom(appearance))).toEqual(appearance)
  })

  it("compara cores sem ligar para maiúsculas", () => {
    const base = visualFrom(DEFAULT_APPEARANCE)
    expect(sameVisual(base, { ...base, corFundo: "#ffffff" })).toBe(true)
    expect(sameVisual(base, { ...base, corFundo: "#fffffe" })).toBe(false)
  })

  it("reconhece a aparência padrão", () => {
    expect(isDefaultAppearance(DEFAULT_APPEARANCE)).toBe(true)
    expect(isDefaultAppearance({ ...DEFAULT_APPEARANCE, corFundo: "#ffffff" })).toBe(true)
    expect(isDefaultAppearance({ ...DEFAULT_APPEARANCE, logoDataUri: "data:image/png;base64,AAAA" })).toBe(false)
  })
})
