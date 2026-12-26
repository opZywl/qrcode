import { readFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { beforeAll, describe, expect, it } from "vitest"
import { readPixels } from "./scan"
import { BLACK, CLEAR, JAPANESE_BYTES, WHITE, blank, gridPixels, latin1, qrPixels, stamp } from "./test-pixels"
import { loadZxing, readWithZxing } from "./zxing"

const KANJI_AND_LATIN = `
  111111100000101111111
  100000100100101000001
  101110101010101011101
  101110101001101011101
  101110101000101011101
  100000101111001000001
  111111101010101111111
  000000001100000000000
  101111100111001111100
  010001010101111000011
  000000111010101100011
  111011001101111000100
  011100110110100100111
  000000001100100100101
  111111100101010010110
  100000101100000111010
  101110101111010011000
  101110101001111101100
  101110101100101100100
  100000100011111100000
  111111101000100100101
`

beforeAll(async () => {
  const file = await readFile(createRequire(import.meta.url).resolve("zxing-wasm/reader/zxing_reader.wasm"))
  await loadZxing(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer)
})

describe("leitura com o ZXing", () => {
  it.each([
    ["link", "https://exemplo.com/a?b=1"],
    ["só números", "0123456789"],
    ["letras maiúsculas", "HELLO WORLD $%*+-./:"],
    ["acento e emoji", "São Paulo 😀"],
    ["cartão com várias linhas", "BEGIN:VCARD\nFN:José Conceição\nEND:VCARD"],
    ["caractere de troca escrito de propósito", "a\ufffdb"],
  ])("dá o mesmo resultado que o jsQR: %s", async (_, text) => {
    const read = await readWithZxing(qrPixels(text))
    expect(read).toMatchObject({ text, legible: true })
    expect(read).toEqual(readPixels(qrPixels(text)))
  })

  it("lê acento gravado em Latin-1", async () => {
    expect(await readWithZxing(qrPixels(latin1("São Paulo")))).toEqual({ text: "São Paulo", legible: true, bytes: 9 })
    expect(await readWithZxing(qrPixels(latin1("é já")))).toEqual({ text: "é já", legible: true, bytes: 4 })
  })

  it.each(Object.entries(JAPANESE_BYTES))("lê texto japonês em Shift-JIS como o jsQR: %s", async (text, bytes) => {
    const read = await readWithZxing(qrPixels(bytes))
    expect(read).toEqual({ text, legible: true, bytes: bytes.length })
    expect(readPixels(qrPixels(bytes))).toEqual(read)
  })

  it("mantém o texto japonês ao lado de bytes que não são UTF-8", async () => {
    const pixels = gridPixels(KANJI_AND_LATIN)
    expect(await readWithZxing(pixels)).toEqual({ text: "点é", legible: true, bytes: 3 })
    expect(readPixels(pixels)?.text).toBe("点é")
  })

  it("avisa quando o conteúdo lido não é texto", async () => {
    expect(await readWithZxing(qrPixels([0xff, 0xd8, 0xff, 0x00, 0x01, 0x90]))).toMatchObject({ legible: false, bytes: 6 })
  })

  it("lê em fundo transparente e com as cores invertidas", async () => {
    expect((await readWithZxing(qrPixels("transparente", BLACK, CLEAR)))?.text).toBe("transparente")
    expect((await readWithZxing(qrPixels("transparente", WHITE, CLEAR)))?.text).toBe("transparente")
    expect((await readWithZxing(qrPixels("invertido", WHITE, BLACK)))?.text).toBe("invertido")
  })

  it("acha um código pequeno em uma foto grande de uma vez só", async () => {
    const photo = stamp(blank(2600, 1950, [170, 170, 170, 255]), "https://exemplo.com/pequeno", 3, 1900, 1400)
    expect((await readWithZxing(photo))?.text).toBe("https://exemplo.com/pequeno")
  })

  it("não inventa leitura em imagem sem QR Code", async () => {
    expect(await readWithZxing(blank(300, 300, WHITE), true)).toBeNull()
    expect(await readWithZxing(blank(300, 300, CLEAR), true)).toBeNull()
  })
})
