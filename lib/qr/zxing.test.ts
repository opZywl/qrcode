import { readFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { beforeAll, describe, expect, it } from "vitest"
import { readPixels } from "./scan"
import { BLACK, CLEAR, WHITE, blank, latin1, qrPixels, stamp } from "./test-pixels"
import { loadZxing, readWithZxing } from "./zxing"

beforeAll(async () => {
  const file = await readFile(createRequire(import.meta.url).resolve("zxing-wasm/reader/zxing_reader.wasm"))
  await loadZxing({ binary: file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer })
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
