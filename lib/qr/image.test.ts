import { describe, expect, it } from "vitest"
import { portableImage } from "./image"

describe("imagem dentro do SVG baixado", () => {
  it("deixa como está o que todo programa abre, inclusive o logo em SVG de versões antigas", async () => {
    for (const tipo of ["png", "jpeg", "jpg", "gif", "bmp", "svg+xml"]) {
      const href = `data:image/${tipo};base64,AAAA`
      expect(await portableImage(href), tipo).toBe(href)
    }
  })
})
