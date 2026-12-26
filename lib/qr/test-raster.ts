import { hexToRgb } from "./color"
import type { QrScene } from "./scene"

type Point = [number, number]

const CURVE_STEPS = 6

function arcPoints([x0, y0]: Point, [x1, y1]: Point, radius: number, large: boolean): Point[] {
  const middle: Point = [(x0 + x1) / 2, (y0 + y1) / 2]
  const half = Math.hypot(x1 - x0, y1 - y0) / 2
  const reach = Math.sqrt(Math.max(0, radius * radius - half * half)) * (large ? -1 : 1)
  const center: Point = [middle[0] - ((y1 - y0) / (2 * half)) * reach, middle[1] + ((x1 - x0) / (2 * half)) * reach]
  const start = Math.atan2(y0 - center[1], x0 - center[0])
  let sweep = Math.atan2(y1 - center[1], x1 - center[0]) - start
  if (sweep <= 0) {
    sweep += Math.PI * 2
  }
  return Array.from({ length: CURVE_STEPS }, (_, index) => {
    const angle = start + (sweep * (index + 1)) / CURVE_STEPS
    return [center[0] + Math.cos(angle) * radius, center[1] + Math.sin(angle) * radius] as Point
  })
}

export function flattenPath(d: string): Point[][] {
  const loops: Point[][] = []
  let loop: Point[] = []
  for (const [, command, rest] of d.matchAll(/([MLQAaz])([^MLQAaz]*)/g)) {
    const numbers = rest.match(/-?\d*\.?\d+/g)?.map(Number) ?? []
    const last = loop[loop.length - 1]
    if (command === "M") {
      loop = [[numbers[0], numbers[1]]]
      loops.push(loop)
    } else if (command === "L") {
      loop.push([numbers[0], numbers[1]])
    } else if (command === "Q") {
      const [cx, cy, x, y] = numbers
      for (let step = 1; step <= CURVE_STEPS; step++) {
        const t = step / CURVE_STEPS
        loop.push([(1 - t) ** 2 * last[0] + 2 * (1 - t) * t * cx + t * t * x, (1 - t) ** 2 * last[1] + 2 * (1 - t) * t * cy + t * t * y])
      }
    } else if (command === "A") {
      loop.push(...arcPoints(last, [numbers[5], numbers[6]], numbers[0], numbers[3] === 1))
    } else if (command === "a") {
      loop.push(...arcPoints(last, [last[0] + numbers[5], last[1] + numbers[6]], numbers[0], numbers[3] === 1))
    }
  }
  return loops
}

export function rasterScene(scene: QrScene): Uint8ClampedArray {
  const data = new Uint8ClampedArray(scene.width * scene.height * 4).fill(255)
  const paint = (row: number, from: number, to: number, fill: string, opacity = 1) => {
    if (row < 0 || row >= scene.height) {
      return
    }
    const { r, g, b } = hexToRgb(fill)
    for (let column = Math.max(0, from); column < Math.min(scene.width, to); column++) {
      const at = (row * scene.width + column) * 4
      data[at] = data[at] * (1 - opacity) + r * opacity
      data[at + 1] = data[at + 1] * (1 - opacity) + g * opacity
      data[at + 2] = data[at + 2] * (1 - opacity) + b * opacity
    }
  }
  const paintBox = (x: number, y: number, width: number, height: number, fill: string, opacity = 1) => {
    for (let row = Math.round(y); row < Math.round(y + height); row++) {
      paint(row, Math.round(x), Math.round(x + width), fill, opacity)
    }
  }

  for (const node of scene.nodes) {
    if (node.kind === "rect") {
      paintBox(node.x, node.y, node.width, node.height, node.fill, node.opacity)
    } else if (node.kind === "image" && !node.clip) {
      paintBox(node.x, node.y, node.width, node.height, "#7f7f7f")
    } else if (node.kind === "path") {
      const crossings: number[][] = Array.from({ length: scene.height }, () => [])
      for (const loop of flattenPath(node.d)) {
        loop.forEach(([x0, y0], index) => {
          const [x1, y1] = loop[(index + 1) % loop.length]
          for (let row = Math.max(0, Math.ceil(Math.min(y0, y1) - 0.5)); row < Math.min(scene.height, Math.ceil(Math.max(y0, y1) - 0.5)); row++) {
            crossings[row].push(x0 + ((row + 0.5 - y0) / (y1 - y0)) * (x1 - x0))
          }
        })
      }
      crossings.forEach((list, row) => {
        list.sort((a, b) => a - b)
        for (let index = 0; index + 1 < list.length; index += 2) {
          paint(row, Math.ceil(list[index] - 0.5), Math.ceil(list[index + 1] - 0.5), node.fill)
        }
      })
    }
  }
  return data
}
