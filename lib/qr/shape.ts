import type { FormatoCantos, FormatoPontos } from "./types"

type Point = readonly [number, number]

export interface Corner {
  x: number
  y: number
  from: number
  to: number
}

export interface CellGrid {
  count: number
  filled: (column: number, row: number) => boolean
}

interface Placement {
  x: number
  y: number
  cell: number
}

const STEPS: readonly Point[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]
const RIGHT = 1
const LEFT = 3
const FINDER = 7
const DOT_RADIUS = 0.48

export const ROUNDING = { outside: 0.5, inside: 0.28 } as const

const FINDER_RADII: Record<FormatoCantos, { outer: number; hole: number; pupil: number }> = {
  square: { outer: 0, hole: 0, pupil: 0 },
  rounded: { outer: 2.1, hole: 1.25, pupil: 0.95 },
  circle: { outer: 3.5, hole: 2.5, pupil: 1.5 },
}

function short(value: number): string {
  return String(Math.round(value * 100) / 100)
}

export function traceOutlines({ count, filled }: CellGrid): Corner[][] {
  const side = count + 1
  const edges = new Uint8Array(side * side)
  const inside = (column: number, row: number) => column >= 0 && row >= 0 && column < count && row < count && filled(column, row)

  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) {
      if (!inside(column, row)) {
        continue
      }
      if (!inside(column, row - 1)) {
        edges[row * side + column] |= 1
      }
      if (!inside(column + 1, row)) {
        edges[row * side + column + 1] |= 2
      }
      if (!inside(column, row + 1)) {
        edges[(row + 1) * side + column + 1] |= 4
      }
      if (!inside(column - 1, row)) {
        edges[(row + 1) * side + column] |= 8
      }
    }
  }

  const outlines: Corner[][] = []
  for (let start = 0; start < edges.length; start++) {
    while (edges[start]) {
      const corners: Corner[] = []
      let x = start % side
      let y = Math.floor(start / side)
      const first = Math.log2(edges[start] & -edges[start])
      let direction = first
      do {
        edges[y * side + x] &= ~(1 << direction)
        x += STEPS[direction][0]
        y += STEPS[direction][1]
        const open = edges[y * side + x]
        const next = [RIGHT, 0, LEFT].map((turn) => (direction + turn) % 4).find((option) => open & (1 << option)) ?? first
        if (next !== direction) {
          corners.push({ x, y, from: direction, to: next })
        }
        direction = next
      } while (y * side + x !== start || edges[start] & (1 << direction))
      outlines.push(corners)
    }
  }
  return outlines
}

export function outlinePath(outlines: readonly Corner[][], { x, y, cell }: Placement, rounded: boolean): string {
  return outlines
    .map((corners) => {
      const parts = corners.map((corner) => {
        const px = x + corner.x * cell
        const py = y + corner.y * cell
        if (!rounded) {
          return `${short(px)} ${short(py)}`
        }
        const radius = cell * ((corner.from + RIGHT) % 4 === corner.to ? ROUNDING.outside : ROUNDING.inside)
        const [fromX, fromY] = STEPS[corner.from]
        const [toX, toY] = STEPS[corner.to]
        return `${short(px - fromX * radius)} ${short(py - fromY * radius)}Q${short(px)} ${short(py)} ${short(px + toX * radius)} ${short(py + toY * radius)}`
      })
      return `M${parts.join("L")}z`
    })
    .join("")
}

export function dotsPath({ count, filled }: CellGrid, { x, y, cell }: Placement): string {
  const radius = cell * DOT_RADIUS
  const size = short(radius)
  const step = short(radius * 2)
  const dots: string[] = []
  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) {
      if (filled(column, row)) {
        dots.push(
          `M${short(x + (column + 0.5) * cell - radius)} ${short(y + (row + 0.5) * cell)}a${size} ${size} 0 1 1 ${step} 0a${size} ${size} 0 1 1 -${step} 0z`,
        )
      }
    }
  }
  return dots.join("")
}

function roundedSquare(x: number, y: number, side: number, radius: number): string {
  const left = short(x)
  const top = short(y)
  const right = short(x + side)
  const bottom = short(y + side)
  if (radius <= 0) {
    return `M${left} ${top}L${right} ${top}L${right} ${bottom}L${left} ${bottom}z`
  }
  const arc = `A${short(radius)} ${short(radius)} 0 0 1 `
  return [
    `M${short(x + radius)} ${top}L${short(x + side - radius)} ${top}`,
    `${arc}${right} ${short(y + radius)}L${right} ${short(y + side - radius)}`,
    `${arc}${short(x + side - radius)} ${bottom}L${short(x + radius)} ${bottom}`,
    `${arc}${left} ${short(y + side - radius)}L${left} ${short(y + radius)}`,
    `${arc}${short(x + radius)} ${top}z`,
  ].join("")
}

export function isFinder(count: number, column: number, row: number): boolean {
  const last = count - FINDER
  return (row < FINDER && (column < FINDER || column >= last)) || (row >= last && column < FINDER)
}

export function alignmentCenters(count: number): number[] {
  const version = (count - 17) / 4
  if (version < 2) {
    return []
  }
  const amount = Math.floor(version / 7) + 2
  const step = Math.floor((version * 8 + amount * 3 + 5) / (amount * 4 - 4)) * 2
  return [6, ...Array.from({ length: amount - 1 }, (_, index) => count - 7 - (amount - 2 - index) * step)]
}

function alignmentTest(count: number): (column: number, row: number) => boolean {
  const centers = alignmentCenters(count)
  const near = (value: number) => centers.find((center) => Math.abs(center - value) <= 2)
  return (column, row) => {
    const x = near(column)
    const y = near(row)
    return x !== undefined && y !== undefined && !isFinder(count, x, y)
  }
}

export function findersPath(count: number, shape: FormatoCantos, { x, y, cell }: Placement): string {
  const radii = FINDER_RADII[shape]
  const last = count - FINDER
  return (
    [
      [0, 0],
      [last, 0],
      [0, last],
    ] as const
  )
    .map(([column, row]) => {
      const left = x + column * cell
      const top = y + row * cell
      const square = (inset: number, radius: number) => roundedSquare(left + inset * cell, top + inset * cell, (FINDER - inset * 2) * cell, radius * cell)
      return square(0, radii.outer) + square(1, radii.hole) + square(2, radii.pupil)
    })
    .join("")
}

export function modulesPath(grid: CellGrid, shape: FormatoPontos, placement: Placement): string {
  if (shape !== "dots") {
    return outlinePath(traceOutlines(grid), placement, shape === "rounded")
  }
  const { count, filled } = grid
  const isAlignment = alignmentTest(count)
  return (
    dotsPath({ count, filled: (column, row) => filled(column, row) && !isAlignment(column, row) }, placement) +
    outlinePath(traceOutlines({ count, filled: (column, row) => filled(column, row) && isAlignment(column, row) }), placement, true)
  )
}
