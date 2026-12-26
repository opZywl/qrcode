import { describe, expect, it } from "vitest"
import { toneFromPixels } from "./loaded-image"

function pixels(...colors: [number, number, number, number][]) {
  return new Uint8ClampedArray(colors.flat())
}

describe("tom da foto de fundo", () => {
  it("mede o ponto mais escuro e o mais claro", () => {
    const tone = toneFromPixels(pixels([0, 0, 0, 255], [255, 255, 255, 255], [128, 128, 128, 255]))
    expect(tone.darkest).toBeCloseTo(0)
    expect(tone.lightest).toBeCloseTo(255)
  })

  it("ignora a parte transparente", () => {
    const tone = toneFromPixels(pixels([0, 0, 0, 0], [200, 200, 200, 255]))
    expect(tone.darkest).toBeCloseTo(200)
    expect(tone.lightest).toBeCloseTo(200)
  })

  it("não deixa um pontinho isolado mandar no resultado", () => {
    const claros = Array.from({ length: 99 }, () => [240, 240, 240, 255] as [number, number, number, number])
    expect(toneFromPixels(pixels([0, 0, 0, 255], ...claros)).darkest).toBeCloseTo(240)
  })

  it("mancha pequena, mas maior que um ponto do código, conta", () => {
    const papel = Array.from({ length: 97 }, () => [250, 250, 250, 255] as [number, number, number, number])
    const mancha = Array.from({ length: 3 }, () => [0, 0, 0, 255] as [number, number, number, number])
    expect(toneFromPixels(pixels(...papel, ...mancha))).toEqual({ darkest: 0, lightest: 250 })
  })

  it("imagem toda transparente não pede véu", () => {
    expect(toneFromPixels(pixels([0, 0, 0, 0]))).toEqual({ darkest: 255, lightest: 0 })
  })
})
