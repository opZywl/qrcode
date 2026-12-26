import type { CSSProperties } from "react"

const CELL = 40
const CELLS: readonly (readonly [column: number, row: number, delay: number])[] = [
  [-17, -7, 0],
  [-15, 3, 2.1],
  [-14, 4, 3.4],
  [-13, -3, 4.2],
  [-12, 8, 1.1],
  [-11, -9, 5.1],
  [-9, 6, 0.6],
  [-8, -6, 2.8],
  [-7, -5, 3.9],
  [-5, 9, 4.6],
  [-4, -10, 1.7],
  [-3, 10, 0.3],
  [-1, -8, 3.1],
  [0, 11, 5.4],
  [2, -11, 0.9],
  [3, 8, 2.4],
  [5, -9, 4.9],
  [6, 7, 1.4],
  [7, 8, 3.6],
  [9, -7, 0.2],
  [10, 5, 5.7],
  [11, -5, 2.6],
  [12, 9, 4.4],
  [13, 1, 1.9],
  [14, -8, 3.3],
  [15, 6, 0.7],
  [16, -2, 5.0],
  [17, 4, 2.2],
]

export function NightCells() {
  return (
    <svg
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 size-full mask-[radial-gradient(800px_circle_at_center,black,transparent)] fill-(--celula)"
    >
      <svg x="50%" y="50%" overflow="visible">
        <g transform="skewY(12)">
          {CELLS.map(([column, row, delay]) => (
            <rect
              key={`${column}:${row}`}
              x={column * CELL}
              y={row * CELL}
              width={CELL - 1}
              height={CELL - 1}
              className="animate-celula"
              style={{ animationDelay: `${-delay}s` } as CSSProperties}
            />
          ))}
        </g>
      </svg>
    </svg>
  )
}
