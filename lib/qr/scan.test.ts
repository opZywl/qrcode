import { encode } from "uqr"
import { describe, expect, it } from "vitest"
import {
  checkScanFile,
  createReadQueue,
  flattenOn,
  hasTransparency,
  MAX_SCAN_FILE_BYTES,
  planCameraRegion,
  planImageRegions,
  readPixels,
  scanImage,
  type PixelImage,
  type ScanRegion,
} from "./scan"

type Color = [number, number, number, number]

const BLACK: Color = [0, 0, 0, 255]
const WHITE: Color = [255, 255, 255, 255]
const CLEAR: Color = [0, 0, 0, 0]

function canvas(width: number, height: number, color: Color): PixelImage {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let index = 0; index < data.length; index += 4) {
    data.set(color, index)
  }
  return { data, width, height }
}

function stamp(image: PixelImage, value: string | number[], module: number, left: number, top: number, dark: Color, light: Color) {
  const { data: rows, size } = encode(value, { ecc: "M", border: 4 })
  for (let y = 0; y < size * module; y++) {
    for (let x = 0; x < size * module; x++) {
      const color = rows[Math.floor(y / module)][Math.floor(x / module)] ? dark : light
      image.data.set(color, ((top + y) * image.width + left + x) * 4)
    }
  }
  return image
}

function qr(value: string | number[], dark: Color = BLACK, light: Color = WHITE, module = 6): PixelImage {
  const side = encode(value, { ecc: "M", border: 4 }).size * module
  return stamp(canvas(side, side, light), value, module, 0, 0, dark, light)
}

function resample(source: PixelImage) {
  return (region: ScanRegion): PixelImage => {
    const output = canvas(region.outputWidth, region.outputHeight, BLACK)
    const stepX = region.width / region.outputWidth
    const stepY = region.height / region.outputHeight
    for (let y = 0; y < region.outputHeight; y++) {
      const fromY = Math.floor(region.y + y * stepY)
      const toY = Math.min(source.height, Math.max(fromY + 1, Math.floor(region.y + (y + 1) * stepY)))
      for (let x = 0; x < region.outputWidth; x++) {
        const fromX = Math.floor(region.x + x * stepX)
        const toX = Math.min(source.width, Math.max(fromX + 1, Math.floor(region.x + (x + 1) * stepX)))
        let sum = 0
        for (let sourceY = fromY; sourceY < toY; sourceY++) {
          for (let sourceX = fromX; sourceX < toX; sourceX++) {
            sum += source.data[(sourceY * source.width + sourceX) * 4]
          }
        }
        const value = sum / ((toY - fromY) * (toX - fromX))
        output.data.set([value, value, value, 255], (y * output.width + x) * 4)
      }
    }
    return output
  }
}

const latin1 = (text: string) => Array.from(text, (char) => char.charCodeAt(0))

describe("leitura dos pontos da imagem", () => {
  it("lê um QR Code comum, com acento em UTF-8", () => {
    expect(readPixels(qr("https://exemplo.com/a?b=1"))?.text).toBe("https://exemplo.com/a?b=1")
    expect(readPixels(qr("São Paulo 😀"))).toMatchObject({ text: "São Paulo 😀", legible: true })
  })

  it("lê acento gravado em Latin-1", () => {
    expect(readPixels(qr(latin1("São Paulo")))).toEqual({ text: "São Paulo", legible: true, bytes: 9 })
    const card = "BEGIN:VCARD\nFN:José Conceição\nEND:VCARD"
    expect(readPixels(qr(latin1(card)))?.text).toBe(card)
  })

  it("avisa quando o conteúdo lido não é texto", () => {
    expect(readPixels(qr([0xff, 0xd8, 0xff, 0x00, 0x01, 0x90]))).toMatchObject({ legible: false, bytes: 6 })
  })

  it("lê QR Code preto e QR Code branco em fundo transparente", () => {
    expect(readPixels(qr("transparente", BLACK, CLEAR))?.text).toBe("transparente")
    expect(readPixels(qr("transparente", WHITE, CLEAR))?.text).toBe("transparente")
  })

  it("lê QR Code com as cores invertidas", () => {
    expect(readPixels(qr("invertido", WHITE, BLACK))?.text).toBe("invertido")
  })

  it("não inventa leitura em imagem sem QR Code", () => {
    expect(readPixels(canvas(300, 300, WHITE))).toBeNull()
    expect(readPixels(canvas(300, 300, CLEAR))).toBeNull()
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

  it("não repete tamanho em imagem pequena", () => {
    const regions = planImageRegions(300, 200)
    expect(regions.filter((region) => region.width === 300).map((region) => region.outputWidth)).toEqual([300, 600])
  })

  it("alterna o quadro inteiro e o centro da câmera, sempre reduzido", () => {
    expect(planCameraRegion(1280, 720, 0)).toMatchObject({ width: 1280, outputWidth: 640, outputHeight: 360 })
    expect(planCameraRegion(1280, 720, 1)).toMatchObject({ x: 280, y: 0, width: 720, height: 720, outputWidth: 640 })
    expect(planCameraRegion(1080, 1920, 1)).toMatchObject({ width: 1080, height: 1080, outputWidth: 640, outputHeight: 640 })
  })
})

describe("busca na imagem", () => {
  const pause = () => Promise.resolve()

  it("acha um código pequeno em uma foto grande", async () => {
    const photo = stamp(canvas(2600, 1950, [170, 170, 170, 255]), "https://exemplo.com/pequeno", 3, 1900, 1400, BLACK, WHITE)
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
      return canvas(20, 20, WHITE)
    }
    const result = await scanImage({ width: 4000, height: 3000, render, pause, now: () => clock, limitMs: 250 })
    expect(result).toEqual({ status: "notFound" })
    expect(attempts).toBe(3)
  })

  it("abandona a leitura quando chega outra imagem", async () => {
    const queue = createReadQueue()
    const first = qr("primeira")
    const second = qr("segunda")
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
