import jsQR from "jsqr"
import { describe, expect, it } from "vitest"
import { encodeMatrix, levelForLogo } from "./matrix"
import { fitsInQr } from "./payload"
import { MIN_DOT_PX, MIN_MODULE_PX, buildScene, estimateText, fitFrameText, logoSide, sceneToSvg, type QrScene, type SceneInput } from "./scene"
import { rasterScene } from "./test-raster"
import { CORNER_SHAPES, DOT_SHAPES, FRAME_TYPES } from "./types"

const LINK = "https://lucas-lima.xyz"
const COMBINATIONS = DOT_SHAPES.flatMap((dotShape) => CORNER_SHAPES.map((cornerShape) => ({ dotShape, cornerShape })))
const PIX =
  "00020126710014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400000209Pedido 105204000053039865405125.505802BR5910Lucas Lima6009Sao Paulo62070503***63041D3D"

function read(scene: QrScene): string | undefined {
  return jsQR(rasterScene(scene), scene.width, scene.height)?.data
}

function scene(value: string, patch: Partial<SceneInput> = {}, level: "L" | "M" | "Q" | "H" = "H"): QrScene {
  const matrix = encodeMatrix(value, level)
  if (!matrix) {
    throw new Error("matriz")
  }
  return buildScene({ matrix, size: 256, margin: 4, dark: "#000000", light: "#ffffff", ...patch })
}

describe("desenho do QR", () => {
  it("usa um número inteiro de pixels por módulo e mantém o tamanho pedido", () => {
    for (const size of [256, 300, 512, 777, 1000]) {
      const result = scene(PIX, { size })
      expect(result.width).toBe(size)
      expect(result.height).toBe(size)
      expect(Number.isInteger(result.code.module)).toBe(true)
      expect(Number.isInteger(result.code.x)).toBe(true)
      expect(result.enlarged).toBe(false)
    }
  })

  it("é lido em todos os tamanhos, inclusive um PIX em 256 px", () => {
    for (const size of [256, 320, 512, 1000]) {
      expect(read(scene(PIX, { size }))).toBe(PIX)
      expect(read(scene(LINK, { size }))).toBe(LINK)
    }
  })

  it("aumenta o tamanho quando ele não permite leitura", () => {
    const result = scene(LINK, { size: 50 })
    expect(result.enlarged).toBe(true)
    expect(result.code.module).toBe(MIN_MODULE_PX)
    expect(result.width).toBe((result.code.count + 8) * MIN_MODULE_PX)
    expect(read(result)).toBe(LINK)
  })

  it("centraliza a sobra e respeita a margem mínima", () => {
    const result = scene(LINK, { size: 300, margin: 2 })
    const left = result.code.x
    const right = result.width - result.code.x - result.code.width
    expect(Math.abs(left - right)).toBeLessThanOrEqual(1)
    expect(left).toBeGreaterThanOrEqual(2 * result.code.module)
  })
})

describe("formato dos pontos e dos cantos", () => {
  it.each(COMBINATIONS)("pontos $dotShape com cantos $cornerShape são lidos, do menor ao maior tamanho", ({ dotShape, cornerShape }) => {
    for (const size of [256, 400, 1024]) {
      for (const value of [LINK, PIX]) {
        expect(read(scene(value, { size, dotShape, cornerShape })), `${size}`).toBe(value)
      }
    }
  })

  it("aumenta o desenho em bolinhas até ele dar para ler", () => {
    const result = scene(PIX, { size: 256, dotShape: "dots" })
    expect(result.enlarged).toBe(true)
    expect(result.code.module).toBe(MIN_DOT_PX)
  })

  it.each(COMBINATIONS)("pontos $dotShape com cantos $cornerShape continuam lidos com logo e com moldura", ({ dotShape, cornerShape }) => {
    const image = { href: "data:image/png;base64,AAAA", width: 200, height: 200 }
    const result = scene(PIX, { size: 700, dotShape, cornerShape, logo: { image, ratio: 0.28, clear: true }, frame: { tipo: "scanMeBottom", texto: "" } })
    expect(read(result)).toBe(PIX)
  })

  it("pinta só os cantos com a cor deles", () => {
    const fills = scene(LINK, { dark: "#112233", corners: "#445566" }).nodes.flatMap((node) => (node.kind === "path" ? [node.fill] : []))
    expect(fills).toEqual(["#112233", "#445566"])
    const same = scene(LINK, { dark: "#112233" }).nodes.flatMap((node) => (node.kind === "path" ? [node.fill] : []))
    expect(same).toEqual(["#112233", "#112233"])
  })
})

describe("molduras", () => {
  it.each(FRAME_TYPES)("%s continua legível com texto longo, em pouco e muito tamanho", (tipo) => {
    for (const size of [100, 256, 800]) {
      for (const value of [LINK, PIX]) {
        const result = scene(value, { size, margin: 0, frame: { tipo, texto: "Aponte a câmera e veja o cardápio de hoje" } })
        expect(read(result), `${size}`).toBe(value)
      }
    }
  })

  it("nunca cortam o texto e nunca o põem em cima do código", () => {
    for (const tipo of FRAME_TYPES) {
      for (const texto of ["", "Oi", "Aponte a câmera e veja o cardápio de hoje", "W".repeat(40)]) {
        const result = scene(LINK, { frame: { tipo, texto } })
        for (const node of result.nodes) {
          if (node.kind !== "text") {
            continue
          }
          const half = estimateText(node.text, node.size) / 2
          expect(node.x - half, `${tipo} esquerda`).toBeGreaterThanOrEqual(0)
          expect(node.x + half, `${tipo} direita`).toBeLessThanOrEqual(result.width)
          expect(node.y, `${tipo} base`).toBeLessThanOrEqual(result.height)
          expect(node.y - node.size, `${tipo} topo`).toBeGreaterThanOrEqual(-1)
          const above = node.y <= result.code.y
          const below = node.y - node.size * 0.8 >= result.code.y + result.code.height
          expect(above || below, `${tipo} sobre o código`).toBe(true)
        }
      }
    }
  })

  it("são todas diferentes entre si", () => {
    const drawings = FRAME_TYPES.map((tipo) => sceneToSvg(scene(LINK, { frame: { tipo, texto: "Oi" } }), "QR"))
    expect(new Set(drawings).size).toBe(FRAME_TYPES.length)
  })

  it("mostram o texto escolhido nas molduras que aceitam texto", () => {
    for (const tipo of ["textBottom", "roundedBorderTextBottom", "topBottomText", "decorativeBorder"] as const) {
      expect(sceneToSvg(scene(LINK, { frame: { tipo, texto: "Cardápio" } }), "QR")).toContain("Cardápio")
    }
  })

  it("quebram o texto longo em duas linhas quando isso aumenta a letra", () => {
    const wide = fitFrameText("Aponte a câmera e veja o cardápio", 200, 24, estimateText)
    expect(wide.lines).toHaveLength(2)
    expect(fitFrameText("Oi", 200, 24, estimateText)).toEqual({ lines: ["Oi"], size: 24 })
  })
})

describe("logo", () => {
  const image = { href: "data:image/png;base64,AAAA", width: 200, height: 100 }

  it("mantém a proporção da imagem e fica no centro do código", () => {
    const result = scene(LINK, { logo: { image, ratio: 0.3, clear: true } })
    const node = result.nodes.find((item) => item.kind === "image")
    if (node?.kind !== "image") {
      throw new Error("logo")
    }
    expect(node.width / node.height).toBeCloseTo(2)
    expect(node.x + node.width / 2).toBeCloseTo(result.code.x + result.code.width / 2)
    expect(node.y + node.height / 2).toBeCloseTo(result.code.y + result.code.height / 2)
  })

  it("é medido sobre o código, sem contar a margem", () => {
    const small = scene(LINK, { size: 1000, margin: 4, logo: { image, ratio: 0.2, clear: true } })
    const large = scene(LINK, { size: 1000, margin: 40, logo: { image, ratio: 0.2, clear: true } })
    for (const result of [small, large]) {
      const node = result.nodes.find((item) => item.kind === "image")
      if (node?.kind !== "image") {
        throw new Error("logo")
      }
      expect(node.width / result.code.width).toBeCloseTo(0.2)
    }
  })

  it("continua legível no maior tamanho permitido, com nível H", () => {
    const square = { ...image, height: 200 }
    for (const value of ["OI", "https://lima.dev/12", LINK, PIX, "a".repeat(400)]) {
      for (const clear of [true, false]) {
        const result = scene(value, { size: 700, logo: { image: square, ratio: 0.4, clear } })
        expect(read(result), `${value.slice(0, 10)} ${clear}`).toBe(value)
      }
    }
  })

  it("não chega aos marcadores nem em código pequeno", () => {
    expect(logoSide(21, 0.3)).toBe(3.5)
    expect(logoSide(25, 0.3)).toBe(5.5)
    expect(logoSide(41, 0.2)).toBeCloseTo(8.2)
    expect(logoSide(41, 0.9)).toBeCloseTo(11.48)
  })

  it("pede a maior correção que ainda cabe", () => {
    expect(levelForLogo(LINK, "L")).toBe("H")
    const long = "a".repeat(2000)
    expect(levelForLogo(long, "L")).toBe("M")
    expect(fitsInQr(long, levelForLogo(long, "L"))).toBe(true)
  })
})

describe("foto de fundo", () => {
  it("cobre a área do código sem deformar", () => {
    const result = scene(LINK, { background: { image: { href: "data:image/webp;base64,AAAA", width: 1200, height: 600 }, veil: 0.5 } })
    const node = result.nodes.find((item) => item.kind === "image")
    if (node?.kind !== "image") {
      throw new Error("foto")
    }
    expect(node.width / node.height).toBeCloseTo(2)
    expect(node.height).toBeCloseTo(256)
    expect(node.clip).toMatchObject({ x: 0, y: 0, width: 256, height: 256 })
  })
})

describe("SVG", () => {
  it("é vetorial e escapa o texto da moldura", () => {
    const svg = sceneToSvg(scene(LINK, { frame: { tipo: "textBottom", texto: `<b>"A" & B</b>` } }), "QR")
    expect(svg).toContain("&lt;b&gt;&quot;A&quot; &amp; B&lt;/b&gt;")
    expect(svg).not.toContain("<image")
    expect(svg).toContain("<path")
  })

  it("troca por espaço o que o XML não aceita", () => {
    const svg = sceneToSvg(scene(LINK, { frame: { tipo: "textBottom", texto: "Menu\u000bdo\u0007dia\uffff" } }), "QR")
    expect(svg).toContain(">Menu do dia <")
  })
})
