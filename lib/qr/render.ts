import { decodeImage } from "./loaded-image"
import { FRAME_FONT, estimateText, type MeasureText, type QrScene, type SceneNode } from "./scene"

interface RenderOptions {
  scale?: number
  backdrop?: string
}

let measuring: CanvasRenderingContext2D | null = null

function frameFont(size: number): string {
  return `700 ${size}px ${FRAME_FONT}`
}

export const measureFrameText: MeasureText = (text, fontSize) => {
  if (typeof document === "undefined") {
    return estimateText(text, fontSize)
  }
  measuring ??= document.createElement("canvas").getContext("2d")
  if (!measuring) {
    return estimateText(text, fontSize)
  }
  measuring.font = frameFont(fontSize)
  return measuring.measureText(text).width
}

function drawNode(context: CanvasRenderingContext2D, node: SceneNode, images: ReadonlyMap<string, HTMLImageElement>) {
  switch (node.kind) {
    case "rect":
      context.globalAlpha = node.opacity
      context.fillStyle = node.fill
      if (node.radius > 0) {
        context.beginPath()
        context.roundRect(node.x, node.y, node.width, node.height, node.radius)
        context.fill()
      } else {
        context.fillRect(node.x, node.y, node.width, node.height)
      }
      context.globalAlpha = 1
      return
    case "path":
      context.fillStyle = node.fill
      context.fill(new Path2D(node.d), "evenodd")
      return
    case "triangle":
      context.fillStyle = node.fill
      context.beginPath()
      node.points.forEach(([x, y], index) => (index === 0 ? context.moveTo(x, y) : context.lineTo(x, y)))
      context.closePath()
      context.fill()
      return
    case "image": {
      const image = images.get(node.href)
      if (!image) {
        return
      }
      context.save()
      if (node.clip) {
        context.beginPath()
        context.roundRect(node.clip.x, node.clip.y, node.clip.width, node.clip.height, node.clip.radius)
        context.clip()
      }
      context.drawImage(image, node.x, node.y, node.width, node.height)
      context.restore()
      return
    }
    case "text":
      context.fillStyle = node.fill
      context.font = frameFont(node.size)
      context.textAlign = "center"
      context.textBaseline = "alphabetic"
      context.fillText(node.text, node.x, node.y)
  }
}

export async function renderScene(scene: QrScene, { scale = 1, backdrop }: RenderOptions = {}): Promise<HTMLCanvasElement> {
  const hrefs = new Set(scene.nodes.flatMap((node) => (node.kind === "image" ? [node.href] : [])))
  const images = new Map(await Promise.all([...hrefs].map(async (href) => [href, await decodeImage(href)] as const)))
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(scene.width * scale))
  canvas.height = Math.max(1, Math.round(scene.height * scale))
  const context = canvas.getContext("2d")
  if (!context) {
    throw new Error("canvas")
  }
  if (backdrop) {
    context.fillStyle = backdrop
    context.fillRect(0, 0, canvas.width, canvas.height)
  }
  context.scale(canvas.width / scene.width, canvas.height / scene.height)
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = "high"
  scene.nodes.forEach((node) => drawNode(context, node, images))
  return canvas
}

export async function sceneToPng(scene: QrScene): Promise<Blob> {
  const canvas = await renderScene(scene)
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("png"))), "image/png")
  })
}
