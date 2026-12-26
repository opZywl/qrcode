import { describe, expect, it } from "vitest"
import { decodeBytes, decodeChunks } from "./scan-text"
import { JAPANESE_BYTES, latin1, windows1252 } from "./test-pixels"

describe("bytes lidos", () => {
  it("prefere UTF-8 e cai para windows-1252", () => {
    expect(decodeBytes([0xc3, 0xa9])).toEqual({ text: "é", legible: true })
    expect(decodeBytes([0xe9])).toEqual({ text: "é", legible: true })
    expect(decodeBytes([0x80, 0x20, 0x35])).toEqual({ text: "€ 5", legible: true })
  })

  it.each(Object.entries(JAPANESE_BYTES))("reconhece texto japonês em Shift-JIS: %s", (text, bytes) => {
    expect(decodeBytes(bytes)).toEqual({ text, legible: true })
  })

  it.each(["bênçãos", "ímãs", "ÁÇÃO E ÀÉÍÓÚ", "áéíóúü", "São João", "¿Qué tal, señor?"])("não confunde com japonês: %s", (text) => {
    expect(decodeBytes(latin1(text))).toEqual({ text, legible: true })
  })

  it("não confunde aspas, travessão e marcadores com japonês", () => {
    expect(decodeBytes([0x72, 0x6f, 0x63, 0x6b, 0x92, 0x6e, 0x92, 0x72, 0x6f, 0x6c, 0x6c]).text).toBe("rock’n’roll")
    expect(decodeBytes([0x95, 0x95, 0x95, 0x95, 0x95, 0x95]).text).toBe("••••••")
    expect(decodeBytes([0x93, 0x53, 0xe3, 0x6f, 0x94, 0x20, 0x97, 0x20, 0xe9]).text).toBe("“São” — é")
  })

  it.each(["•AÇÃO DE NATAL", "PROMOÇÃO—AÇÃO", "D’AÇÃO", "“déjà”", "L’ÉTÉ", "SOLUÇÃO–AÇÕES", "ça–Cœur"])("marca colada em letra acentuada continua em português: %s", (text) => {
    expect(decodeBytes(windows1252(text))).toEqual({ text, legible: true })
  })

  it("lê japonês só com kanji", () => {
    expect(decodeBytes([0x8a, 0x94, 0x8e, 0xae, 0x89, 0xef, 0x8e, 0xd0]).text).toBe("株式会社")
    expect(decodeBytes([0x93, 0xfa, 0x96, 0x7b, 0x8c, 0xea]).text).toBe("日本語")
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
