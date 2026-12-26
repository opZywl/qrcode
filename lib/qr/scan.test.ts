import { describe, expect, it } from "vitest"
import {
  checkScanFile,
  createReadQueue,
  flattenOn,
  hasTransparency,
  MAX_SCAN_FILE_BYTES,
  planCameraRegion,
  planImageRegions,
  planPhotoRegions,
  readPixels,
  scanImage,
} from "./scan"
import { BLACK, CLEAR, WHITE, blank, latin1, qrPixels, resample, stamp } from "./test-pixels"

describe("leitura dos pontos da imagem", () => {
  it("lê um QR Code comum, com acento em UTF-8", () => {
    expect(readPixels(qrPixels("https://exemplo.com/a?b=1"))?.text).toBe("https://exemplo.com/a?b=1")
    expect(readPixels(qrPixels("São Paulo 😀"))).toMatchObject({ text: "São Paulo 😀", legible: true })
  })

  it("lê acento gravado em Latin-1", () => {
    expect(readPixels(qrPixels(latin1("São Paulo")))).toEqual({ text: "São Paulo", legible: true, bytes: 9 })
    const card = "BEGIN:VCARD\nFN:José Conceição\nEND:VCARD"
    expect(readPixels(qrPixels(latin1(card)))?.text).toBe(card)
  })

  it("avisa quando o conteúdo lido não é texto", () => {
    expect(readPixels(qrPixels([0xff, 0xd8, 0xff, 0x00, 0x01, 0x90]))).toMatchObject({ legible: false, bytes: 6 })
  })

  it("lê QR Code preto e QR Code branco em fundo transparente", () => {
    expect(readPixels(qrPixels("transparente", BLACK, CLEAR))?.text).toBe("transparente")
    expect(readPixels(qrPixels("transparente", WHITE, CLEAR))?.text).toBe("transparente")
  })

  it("lê QR Code com as cores invertidas", () => {
    expect(readPixels(qrPixels("invertido", WHITE, BLACK))?.text).toBe("invertido")
  })

  it("não inventa leitura em imagem sem QR Code", () => {
    expect(readPixels(blank(300, 300, WHITE))).toBeNull()
    expect(readPixels(blank(300, 300, CLEAR))).toBeNull()
  })
})

describe("fundo da imagem", () => {
  it("reconhece transparência e pinta a cor por baixo", () => {
    const half = new Uint8ClampedArray([0, 0, 0, 0, 200, 100, 0, 255])
    expect(hasTransparency(half)).toBe(true)
    expect(hasTransparency(new Uint8ClampedArray([1, 2, 3, 255]))).toBe(false)
    expect([...flattenOn(half, 255)]).toEqual([255, 255, 255, 255, 200, 100, 0, 255])
    expect([...flattenOn(half, 0)]).toEqual([0, 0, 0, 255, 200, 100, 0, 255])
  })
})

describe("regiões da busca", () => {
  it("começa pela imagem inteira e cobre tudo com recortes que se sobrepõem", () => {
    const regions = planImageRegions(4000, 3000)
    expect(regions[0]).toEqual({ x: 0, y: 0, width: 4000, height: 3000, outputWidth: 1000, outputHeight: 750 })
    const crops = regions.filter((region) => region.width === 2000)
    expect(Math.min(...crops.map((crop) => crop.x))).toBe(0)
    expect(Math.max(...crops.map((crop) => crop.x + crop.width))).toBe(4000)
    expect(Math.max(...crops.map((crop) => crop.y + crop.height))).toBe(3000)
    expect(new Set(crops.map((crop) => crop.x)).size).toBe(3)
    for (const region of regions) {
      expect(region.x + region.width).toBeLessThanOrEqual(4000)
      expect(region.y + region.height).toBeLessThanOrEqual(3000)
      expect(Math.max(region.outputWidth, region.outputHeight)).toBeLessThanOrEqual(1000)
    }
  })

  it("lê a foto inteira em dois tamanhos e no original, sem repetir, sem aumentar e com teto", () => {
    const sides = (width: number, height: number) => planPhotoRegions(width, height).map((region) => region.outputWidth)
    expect(sides(4000, 3000)).toEqual([1600, 960, 4000])
    expect(sides(1200, 900)).toEqual([1200, 960])
    expect(sides(300, 200)).toEqual([300])
    expect(sides(8000, 6000)).toEqual([1600, 960, 4096])
  })

  it("não repete tamanho em imagem pequena", () => {
    const regions = planImageRegions(300, 200)
    expect(regions.filter((region) => region.width === 300).map((region) => region.outputWidth)).toEqual([300, 600])
  })

  it("alterna o quadro inteiro e o centro da câmera, sempre reduzido", () => {
    expect(planCameraRegion(1280, 720, 0)).toMatchObject({ width: 1280, outputWidth: 960, outputHeight: 540 })
    expect(planCameraRegion(1280, 720, 1)).toMatchObject({ x: 280, y: 0, width: 720, height: 720, outputWidth: 720 })
    expect(planCameraRegion(1080, 1920, 1)).toMatchObject({ width: 1080, height: 1080, outputWidth: 960, outputHeight: 960 })
  })
})

describe("busca na imagem", () => {
  const pause = () => Promise.resolve()

  it("acha um código pequeno em uma foto grande", async () => {
    const photo = stamp(blank(2600, 1950, [170, 170, 170, 255]), "https://exemplo.com/pequeno", 3, 1900, 1400)
    const render = resample(photo)
    const whole = planImageRegions(2600, 1950).filter((region) => region.width === 2600)
    expect(whole.map((region) => readPixels(render(region)))).toEqual([null, null])
    const result = await scanImage({ width: 2600, height: 1950, render, pause, limitMs: 60000 })
    expect(result).toMatchObject({ status: "found", read: { text: "https://exemplo.com/pequeno" } })
  }, 60000)

  it("para quando o tempo acaba", async () => {
    let clock = 0
    let attempts = 0
    const render = () => {
      attempts++
      clock += 100
      return blank(20, 20, WHITE)
    }
    const result = await scanImage({ width: 4000, height: 3000, render, pause, now: () => clock, limitMs: 250 })
    expect(result).toEqual({ status: "notFound" })
    expect(attempts).toBe(3)
  })

  it("abandona a leitura quando chega outra imagem", async () => {
    const queue = createReadQueue()
    const first = qrPixels("primeira")
    const second = qrPixels("segunda")
    const firstResult = scanImage({ ...first, render: () => first, isCancelled: queue.start() })
    const secondResult = scanImage({ ...second, render: () => second, isCancelled: queue.start() })
    expect(await firstResult).toEqual({ status: "cancelled" })
    expect(await secondResult).toMatchObject({ status: "found", read: { text: "segunda" } })
  })

  it("cancela a leitura em andamento ao fechar", () => {
    const queue = createReadQueue()
    const isCancelled = queue.start()
    expect(isCancelled()).toBe(false)
    queue.cancel()
    expect(isCancelled()).toBe(true)
  })
})

describe("arquivo escolhido", () => {
  it("recusa o que não é imagem e o que passa de 10 MB", () => {
    expect(checkScanFile({ type: "application/pdf", size: 10 })).toBe("type")
    expect(checkScanFile({ type: "image/png", size: MAX_SCAN_FILE_BYTES + 1 })).toBe("size")
    expect(checkScanFile({ type: "image/png", size: MAX_SCAN_FILE_BYTES })).toBeNull()
    expect(checkScanFile({ type: "", size: 10 })).toBeNull()
  })
})
