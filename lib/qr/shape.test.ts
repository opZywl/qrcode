import { describe, expect, it } from "vitest"
import { encodeMatrix } from "./matrix"
import { alignmentCenters, isFinder, modulesPath, outlinePath, traceOutlines, type CellGrid } from "./shape"
import { flattenPath } from "./test-raster"

function grid(...rows: string[]): CellGrid {
  return { count: rows.length, filled: (column, row) => rows[row][column] === "#" }
}

function area(points: [number, number][]): number {
  return points.reduce((sum, [x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length]
    return sum + (x * nextY - nextX * y) / 2
  }, 0)
}

function filledArea(shape: CellGrid): number {
  return flattenPath(outlinePath(traceOutlines(shape), { x: 0, y: 0, cell: 1 }, false)).reduce((sum, loop) => sum + area(loop), 0)
}

describe("contorno dos pontos", () => {
  it("desenha um quadrado com quatro cantos", () => {
    const outlines = traceOutlines(grid("##.", "##.", "..."))
    expect(outlines).toHaveLength(1)
    expect(outlines[0]).toHaveLength(4)
  })

  it("separa quadrados que só se tocam pela ponta", () => {
    const outlines = traceOutlines(grid("#..", ".#.", "..#"))
    expect(outlines.map((corners) => corners.length)).toEqual([4, 4, 4])
    expect(traceOutlines(grid(".#.", "#..", "...")).map((corners) => corners.length)).toEqual([4, 4])
  })

  it("abre o buraco no meio com sentido contrário", () => {
    const ring = grid("###", "#.#", "###")
    expect(traceOutlines(ring)).toHaveLength(2)
    expect(filledArea(ring)).toBe(8)
  })

  it("cobre exatamente os pontos escuros de um código real", () => {
    const matrix = encodeMatrix("https://lucas-lima.xyz", "H")!
    const code: CellGrid = { count: matrix.length, filled: (column, row) => matrix[row][column] }
    const dark = matrix.flat().filter(Boolean).length
    expect(filledArea(code)).toBe(dark)
  })

  it("não desenha nada quando não há pontos", () => {
    const empty = grid("..", "..")
    expect(modulesPath(empty, "square", { x: 0, y: 0, cell: 4 })).toBe("")
    expect(modulesPath(empty, "rounded", { x: 0, y: 0, cell: 4 })).toBe("")
    expect(modulesPath(empty, "dots", { x: 0, y: 0, cell: 4 })).toBe("")
  })

  it("arredonda sem sair do quadrado do ponto", () => {
    const loops = flattenPath(modulesPath(grid("#.", ".."), "rounded", { x: 0, y: 0, cell: 10 }))
    const values = loops.flat(2)
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...values)).toBeLessThanOrEqual(10)
  })
})

describe("marcas de alinhamento", () => {
  it("ficam onde o codificador as desenha, em todas as versões", () => {
    for (let size = 1; size <= 1200; size += 23) {
      const matrix = encodeMatrix("a".repeat(size), "H")!
      const centers = alignmentCenters(matrix.length)
      for (const row of centers) {
        for (const column of centers) {
          if (isFinder(matrix.length, column, row)) {
            continue
          }
          const pattern = [-2, -1, 0, 1, 2].map((y) => [-2, -1, 0, 1, 2].map((x) => (matrix[row + y][column + x] ? "#" : ".")).join(""))
          expect(pattern, `${matrix.length} ${column} ${row}`).toEqual(["#####", "#...#", "#.#.#", "#...#", "#####"])
        }
      }
    }
  })
})

describe("cantos do código", () => {
  it("são os três marcadores de 7 por 7", () => {
    expect(isFinder(21, 0, 0)).toBe(true)
    expect(isFinder(21, 14, 6)).toBe(true)
    expect(isFinder(21, 6, 14)).toBe(true)
    expect(isFinder(21, 14, 14)).toBe(false)
    expect(isFinder(21, 7, 0)).toBe(false)
  })
})
