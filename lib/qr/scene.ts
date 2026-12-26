import type { QrMatrix } from "./matrix"
import { findersPath, isFinder, modulesPath } from "./shape"
import type { FormatoCantos, FormatoPontos, TipoFrame } from "./types"

export const MIN_MODULE_PX = 3
export const MIN_DOT_PX = 6
export const MAX_LOGO_RATIO = 0.28
export const MIN_LOGO_RATIO = 0.1
export const FRAME_MIN_MARGIN = 2
export const FRAME_FONT = "Arial, Helvetica, sans-serif"
export const DEFAULT_FRAME_TEXT = "QR CODE"
export const SCAN_ME_TEXT = "SCAN ME"

export interface SceneImage {
  href: string
  width: number
  height: number
}

export type MeasureText = (text: string, fontSize: number) => number

export interface SceneInput {
  matrix: QrMatrix
  size: number
  margin: number
  dark: string
  light: string
  corners?: string
  dotShape?: FormatoPontos
  cornerShape?: FormatoCantos
  logo?: { image: SceneImage; ratio: number; clear: boolean } | null
  background?: { image: SceneImage; veil: number } | null
  frame?: { tipo: TipoFrame; texto: string } | null
  measure?: MeasureText
}

interface Box {
  x: number
  y: number
  width: number
  height: number
}

export type SceneNode =
  | ({ kind: "rect"; radius: number; fill: string; opacity: number } & Box)
  | { kind: "path"; d: string; fill: string; crisp: boolean }
  | { kind: "triangle"; points: [number, number][]; fill: string }
  | ({ kind: "image"; href: string; clip: (Box & { radius: number }) | null } & Box)
  | { kind: "text"; text: string; x: number; y: number; size: number; fill: string }

export interface QrScene {
  width: number
  height: number
  code: Box & { module: number; count: number }
  enlarged: boolean
  nodes: SceneNode[]
}

interface FrameLayout {
  width: number
  height: number
  x: number
  y: number
  innerRadius: number
  before: SceneNode[]
  after: SceneNode[]
}

export const estimateText: MeasureText = (text, fontSize) =>
  [...text].reduce((width, char) => width + (/[MW@%]/.test(char) ? 0.9 : /[ilI.,:;'|!\s]/.test(char) ? 0.33 : /[A-Z0-9]/.test(char) ? 0.72 : 0.6), 0) *
  fontSize

function rect(x: number, y: number, width: number, height: number, fill: string, radius = 0, opacity = 1): SceneNode {
  return { kind: "rect", x, y, width, height, fill, radius, opacity }
}

function splitInTwo(text: string): [string, string] | null {
  const middle = text.length / 2
  let best = -1
  for (let index = 0; index < text.length; index++) {
    if (text[index] === " " && (best < 0 || Math.abs(index - middle) < Math.abs(best - middle))) {
      best = index
    }
  }
  return best > 0 ? [text.slice(0, best), text.slice(best + 1)] : null
}

export function fitFrameText(text: string, maxWidth: number, baseSize: number, measure: MeasureText): { lines: string[]; size: number } {
  const sizeFor = (lines: string[], limit: number) => {
    const widest = Math.max(...lines.map((line) => measure(line, 100)))
    return widest > 0 ? Math.min(limit, Math.floor((maxWidth * 100 * 10) / widest) / 10) : limit
  }
  const single = sizeFor([text], baseSize)
  const halves = single < baseSize * 0.7 ? splitInTwo(text) : null
  if (halves) {
    const double = sizeFor(halves, baseSize * 0.62)
    if (double > single) {
      return { lines: halves, size: double }
    }
  }
  return { lines: [text], size: single }
}

function textNodes(text: string, box: Box, baseSize: number, fill: string, measure: MeasureText): SceneNode[] {
  const { lines, size } = fitFrameText(text, box.width, baseSize, measure)
  const step = size * 1.15
  const first = box.y + box.height / 2 - ((lines.length - 1) * step) / 2 + size * 0.36
  return lines.map((line, index) => ({
    kind: "text",
    text: line,
    x: box.x + box.width / 2,
    y: Math.round((first + index * step) * 10) / 10,
    size,
    fill,
  }))
}

function layoutFrame(tipo: TipoFrame, texto: string, size: number, dark: string, light: string, measure: MeasureText): FrameLayout {
  const unit = (share: number, minimum = 1) => Math.max(minimum, Math.round((size * share) / 100))
  const label = texto.trim()

  switch (tipo) {
    case "textBottom": {
      const area = unit(15, 12)
      const height = size + area
      return {
        width: size,
        height,
        x: 0,
        y: 0,
        innerRadius: 0,
        before: [rect(0, 0, size, height, light)],
        after: textNodes(
          label || DEFAULT_FRAME_TEXT,
          { x: unit(5), y: size - unit(3), width: size - unit(5) * 2, height: area },
          unit(9, 6),
          dark,
          measure,
        ),
      }
    }
    case "scanMeBottom": {
      const side = unit(6, 3)
      const arrow = unit(4, 2)
      const bar = unit(16, 12)
      const height = size + arrow + bar + side
      const top = size + arrow
      const center = size / 2
      return {
        width: size,
        height,
        x: 0,
        y: 0,
        innerRadius: 0,
        before: [rect(0, 0, size, height, light)],
        after: [
          rect(side, top, size - side * 2, bar, dark, unit(4, 2)),
          {
            kind: "triangle",
            points: [
              [center - unit(5, 3), top + 1],
              [center, top - arrow],
              [center + unit(5, 3), top + 1],
            ],
            fill: dark,
          },
          ...textNodes(SCAN_ME_TEXT, { x: side * 2, y: top, width: size - side * 4, height: bar }, unit(9.5, 6), light, measure),
        ],
      }
    }
    case "simpleBorder": {
      const line = unit(2, 2)
      const side = size + line * 2
      return {
        width: side,
        height: side,
        x: line,
        y: line,
        innerRadius: 0,
        before: [rect(0, 0, side, side, dark), rect(line, line, size, size, light)],
        after: [],
      }
    }
    case "roundedBorderTextBottom": {
      const line = unit(3, 2)
      const radius = unit(9, 4)
      const area = unit(18, 14)
      const width = size + line * 2
      const height = size + line + area
      return {
        width,
        height,
        x: line,
        y: line,
        innerRadius: Math.max(0, radius - line),
        before: [rect(0, 0, width, height, dark, radius), rect(line, line, size, size, light, Math.max(0, radius - line))],
        after: textNodes(
          label || DEFAULT_FRAME_TEXT,
          { x: line + unit(4), y: size + line, width: size - unit(4) * 2, height: area },
          unit(9.5, 6),
          light,
          measure,
        ),
      }
    }
    case "topBottomText": {
      const area = unit(14, 12)
      const height = size + area * 2
      const inner = { x: unit(5), width: size - unit(5) * 2, height: area }
      return {
        width: size,
        height,
        x: 0,
        y: area,
        innerRadius: 0,
        before: [rect(0, 0, size, height, light)],
        after: [
          ...textNodes(SCAN_ME_TEXT, { ...inner, y: unit(3) }, unit(9, 6), dark, measure),
          ...textNodes(label || DEFAULT_FRAME_TEXT, { ...inner, y: size + area - unit(3) }, unit(9, 6), dark, measure),
        ],
      }
    }
    case "decorativeBorder": {
      const pad = unit(6, 5)
      const line = unit(2.4, 2)
      const length = unit(17, 10)
      const area = label ? unit(14, 12) : 0
      const side = size + pad * 2
      const height = side + area
      const corners = [
        [0, 0],
        [side, 0],
        [0, side],
        [side, side],
      ].flatMap(([x, y]) => [
        rect(x ? x - length : 0, y ? y - line : 0, length, line, dark),
        rect(x ? x - line : 0, y ? y - length : 0, line, length, dark),
      ])
      return {
        width: side,
        height,
        x: pad,
        y: pad,
        innerRadius: 0,
        before: [rect(0, 0, side, height, light), ...corners],
        after: label ? textNodes(label, { x: unit(4), y: side, width: side - unit(4) * 2, height: area }, unit(9, 6), dark, measure) : [],
      }
    }
    case "modernFrame": {
      const line = unit(5, 3)
      const radius = unit(13, 6)
      const side = size + line * 2
      return {
        width: side,
        height: side,
        x: line,
        y: line,
        innerRadius: Math.max(0, radius - line),
        before: [rect(0, 0, side, side, dark, radius), rect(line, line, size, size, light, Math.max(0, radius - line))],
        after: [],
      }
    }
    case "classicFrame": {
      const thick = unit(1.8, 2)
      const gap = unit(1.6, 2)
      const thin = unit(0.6, 1)
      const pad = thick + gap + thin
      const side = size + pad * 2
      const inset = (value: number, fill: string) => rect(value, value, side - value * 2, side - value * 2, fill)
      return {
        width: side,
        height: side,
        x: pad,
        y: pad,
        innerRadius: 0,
        before: [inset(0, dark), inset(thick, light), inset(thick + gap, dark), inset(pad, light)],
        after: [],
      }
    }
    case "none":
      return { width: size, height: size, x: 0, y: 0, innerRadius: 0, before: [rect(0, 0, size, size, light)], after: [] }
  }
}

function fitInside(image: SceneImage, side: number) {
  const scale = side / Math.max(image.width, image.height)
  return { width: Math.max(1, image.width * scale), height: Math.max(1, image.height * scale) }
}

function coverBox(image: SceneImage, area: Box): Box {
  const scale = Math.max(area.width / image.width, area.height / image.height)
  const width = image.width * scale
  const height = image.height * scale
  return { x: area.x + (area.width - width) / 2, y: area.y + (area.height - height) / 2, width, height }
}

export function logoSide(count: number, ratio: number): number {
  const share = Math.min(MAX_LOGO_RATIO, Math.max(0.05, ratio))
  return Math.min(count * share, count / 2 - 7)
}

export function buildScene(input: SceneInput): QrScene {
  const { matrix, dark, light, measure = estimateText, dotShape = "square", cornerShape = "square" } = input
  const frame = input.frame && input.frame.tipo !== "none" ? input.frame : null
  const count = matrix.length
  const margin = Math.max(0, Math.round(input.margin), frame ? FRAME_MIN_MARGIN : 0)
  const total = count + margin * 2
  const requested = Math.max(1, Math.round(input.size))
  const size = Math.max(requested, total * (dotShape === "dots" ? MIN_DOT_PX : MIN_MODULE_PX))
  const cell = Math.floor(size / total)
  const layout = layoutFrame(frame?.tipo ?? "none", frame?.texto ?? "", size, dark, light, measure)
  const codeSize = cell * count
  const originX = layout.x + Math.floor((size - codeSize) / 2)
  const originY = layout.y + Math.floor((size - codeSize) / 2)
  const nodes: SceneNode[] = [...layout.before]

  if (input.background) {
    const area = { x: layout.x, y: layout.y, width: size, height: size }
    nodes.push({
      kind: "image",
      href: input.background.image.href,
      ...coverBox(input.background.image, area),
      clip: { ...area, radius: layout.innerRadius },
    })
    if (input.background.veil > 0) {
      nodes.push(rect(area.x, area.y, size, size, light, layout.innerRadius, input.background.veil))
    }
  }

  let skip: (column: number, row: number) => boolean = () => false
  let logoNode: SceneNode | null = null

  if (input.logo) {
    const box = fitInside(input.logo.image, logoSide(count, input.logo.ratio) * cell)
    const left = (codeSize - box.width) / 2
    const top = (codeSize - box.height) / 2
    logoNode = {
      kind: "image",
      href: input.logo.image.href,
      x: originX + left,
      y: originY + top,
      width: box.width,
      height: box.height,
      clip: null,
    }
    if (input.logo.clear) {
      const pad = cell * 0.5
      const fromX = left - pad
      const toX = left + box.width + pad
      const fromY = top - pad
      const toY = top + box.height + pad
      skip = (column, row) =>
        (column + 1) * cell > fromX && column * cell < toX && (row + 1) * cell > fromY && row * cell < toY
    }
  }

  const placement = { x: originX, y: originY, cell }
  const filled = (column: number, row: number) => matrix[row][column] && !isFinder(count, column, row) && !skip(column, row)
  nodes.push(
    { kind: "path", d: modulesPath({ count, filled }, dotShape, placement), fill: dark, crisp: dotShape === "square" },
    { kind: "path", d: findersPath(count, cornerShape, placement), fill: input.corners || dark, crisp: cornerShape === "square" },
  )
  if (logoNode) {
    nodes.push(logoNode)
  }
  nodes.push(...layout.after)

  return {
    width: layout.width,
    height: layout.height,
    code: { x: originX, y: originY, width: codeSize, height: codeSize, module: cell, count },
    enlarged: size > requested,
    nodes,
  }
}

const XML_FORBIDDEN_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g

function escapeXml(value: string): string {
  return value.replace(XML_FORBIDDEN_RE, " ").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
}

function round(value: number): number {
  return Math.round(value * 100) / 100
}

function nodeToSvg(node: SceneNode, index: number): string {
  switch (node.kind) {
    case "rect":
      return `<rect x="${round(node.x)}" y="${round(node.y)}" width="${round(node.width)}" height="${round(node.height)}"${node.radius ? ` rx="${round(node.radius)}"` : ""} fill="${escapeXml(node.fill)}"${node.opacity < 1 ? ` fill-opacity="${node.opacity}"` : ""}/>`
    case "path":
      return `<path fill-rule="evenodd"${node.crisp ? ' shape-rendering="crispEdges"' : ""} fill="${escapeXml(node.fill)}" d="${node.d}"/>`
    case "triangle":
      return `<path fill="${escapeXml(node.fill)}" d="M${node.points.map(([x, y]) => `${round(x)} ${round(y)}`).join("L")}z"/>`
    case "image": {
      const image = `<image xlink:href="${escapeXml(node.href)}" x="${round(node.x)}" y="${round(node.y)}" width="${round(node.width)}" height="${round(node.height)}" preserveAspectRatio="none"`
      if (!node.clip) {
        return `${image}/>`
      }
      const { x, y, width, height, radius } = node.clip
      return `<clipPath id="recorte${index}"><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}"/></clipPath>${image} clip-path="url(#recorte${index})"/>`
    }
    case "text":
      return `<text x="${round(node.x)}" y="${round(node.y)}" font-family="${FRAME_FONT}" font-size="${round(node.size)}" font-weight="700" text-anchor="middle" fill="${escapeXml(node.fill)}">${escapeXml(node.text)}</text>`
  }
}

export function sceneToSvg(scene: QrScene, title: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${scene.width}" height="${scene.height}" viewBox="0 0 ${scene.width} ${scene.height}" role="img"><title>${escapeXml(title)}</title>${scene.nodes.map(nodeToSvg).join("")}</svg>`
}
