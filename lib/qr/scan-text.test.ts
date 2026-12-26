import { describe, expect, it } from "vitest"
import { decodeBytes, decodeChunks } from "./scan-text"

describe("bytes lidos", () => {
  it("prefere UTF-8 e cai para windows-1252", () => {
    expect(decodeBytes([0xc3, 0xa9])).toEqual({ text: "é", legible: true })
    expect(decodeBytes([0xe9])).toEqual({ text: "é", legible: true })
    expect(decodeBytes([0x80, 0x20, 0x35])).toEqual({ text: "€ 5", legible: true })
  })

  it("junta trechos numéricos e Latin-1 sem perder nada", () => {
    const chunks = [
      { type: "numeric", text: "123" },
      { type: "byte", text: "", bytes: [0x20, 0x53, 0xe3, 0x6f] },
    ]
    expect(decodeChunks(chunks, [0x31, 0x32, 0x33, 0x20, 0x53, 0xe3, 0x6f])).toEqual({ text: "123 São", legible: true, bytes: 7 })
  })

  it("mantém o texto japonês dos trechos kanji", () => {
    const chunks = [
      { type: "kanji", text: "点", bytes: [0x93, 0x5f] },
      { type: "byte", text: "", bytes: [0xe9] },
    ]
    expect(decodeChunks(chunks, [0x93, 0x5f, 0xe9])?.text).toBe("点é")
  })

  it("trata código vazio como não lido", () => {
    expect(decodeChunks([], [])).toBeNull()
  })
})
