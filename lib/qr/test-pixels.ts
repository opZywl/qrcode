import { encode } from "uqr"
import type { PixelImage, ScanRegion } from "./scan"

export type Color = [number, number, number, number]

export const BLACK: Color = [0, 0, 0, 255]
export const WHITE: Color = [255, 255, 255, 255]
export const CLEAR: Color = [0, 0, 0, 0]

export function blank(width: number, height: number, color: Color): PixelImage {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let index = 0; index < data.length; index += 4) {
    data.set(color, index)
  }
  return { data, width, height }
}

export function stamp(
  image: PixelImage,
  value: string | number[],
  module: number,
  left: number,
  top: number,
  dark: Color = BLACK,
  light: Color = WHITE,
): PixelImage {
  return stampRows(image, encode(value, { ecc: "M", border: 4 }).data, module, left, top, dark, light)
}

function stampRows(image: PixelImage, rows: readonly boolean[][], module: number, left: number, top: number, dark: Color, light: Color): PixelImage {
  const side = rows.length * module
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const color = rows[Math.floor(y / module)][Math.floor(x / module)] ? dark : light
      image.data.set(color, ((top + y) * image.width + left + x) * 4)
    }
  }
  return image
}

export function gridPixels(grid: string, module = 6): PixelImage {
  const rows = grid.trim().split(/\s+/)
  const side = rows.length + 8
  const modules = Array.from({ length: side }, (_, y) => Array.from({ length: side }, (_, x) => rows[y - 4]?.[x - 4] === "1"))
  return stampRows(blank(side * module, side * module, WHITE), modules, module, 0, 0, BLACK, WHITE)
}

export function qrPixels(value: string | number[], dark: Color = BLACK, light: Color = WHITE, module = 6): PixelImage {
  const side = encode(value, { ecc: "M", border: 4 }).size * module
  return stamp(blank(side, side, light), value, module, 0, 0, dark, light)
}

export function resample(source: PixelImage) {
  return (region: ScanRegion): PixelImage => {
    const output = blank(region.outputWidth, region.outputHeight, BLACK)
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

export const JAPANESE_BYTES = {
  "こんにちは": [0x82, 0xb1, 0x82, 0xf1, 0x82, 0xc9, 0x82, 0xbf, 0x82, 0xcd],
  "東京都1-2": [0x93, 0x8c, 0x8b, 0x9e, 0x93, 0x73, 0x31, 0x2d, 0x32],
  "点ﾃｽﾄ": [0x93, 0x5f, 0xc3, 0xbd, 0xc4],
}

export function latin1(text: string): number[] {
  return Array.from(text, (char) => char.charCodeAt(0))
}

const WINDOWS_1252 = new Map(
  Array.from({ length: 256 }, (_, byte) => [new TextDecoder("windows-1252").decode(Uint8Array.of(byte)), byte]),
)

export function windows1252(text: string): number[] {
  return Array.from(text, (char) => WINDOWS_1252.get(char) ?? 0x3f)
}
