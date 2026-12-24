// The dithered sky and win-chance fill, as plain numbers both clients can draw. The maths is
// docs/mockups/sky/dither.js: an 8x8 Bayer threshold with a little value noise. Each grid is a flat
// array of cells, row by row, holding a colour index or EMPTY. The website paints a grid as pixels;
// cellPaths turns it into SVG paths.

/** Side of a sky cell and of a chart cell, in points. */
export const SKY_CELL = 4
export const CHART_CELL = 3
export const EMPTY = -1

/** Height of the sky band, where it stops being solid and where it is gone, in points. */
export const SKY_SIZE = {
  desktop: { height: 180, solid: 70, end: 176 },
  phone: { height: 132, solid: 46, end: 128 },
  /** Phone pages with a back button. */
  phoneBack: { height: 168, solid: 92, end: 164 },
}

const BAYER = Array.from({ length: 64 }, (_, i) => {
  const x = i % 8
  const y = i >> 3
  let r = 0
  for (let b = 1; b < 8; b *= 2) {
    const u = Math.floor(x / b) % 2
    const v = Math.floor(y / b) % 2
    r = r * 4 + 2 * ((u + v) % 2) + v
  }
  return (r + 0.5) / 64
})
const bayer = (x: number, y: number) => BAYER[(y & 7) * 8 + (x & 7)]

const hash = (x: number, y: number, seed: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453
  return v - Math.floor(v)
}

function valueNoise(x: number, y: number, seed: number) {
  const i = Math.floor(x)
  const j = Math.floor(y)
  const f = x - i
  const g = y - j
  const u = f * f * (3 - 2 * f)
  const v = g * g * (3 - 2 * g)
  const top = hash(i, j, seed) * (1 - u) + hash(i + 1, j, seed) * u
  const bottom = hash(i, j + 1, seed) * (1 - u) + hash(i + 1, j + 1, seed) * u
  return top * (1 - v) + bottom * v
}

const noise = (x: number, y: number, seed: number) => valueNoise(x, y, seed) * 0.62 + valueNoise(x * 2.1, y * 2.1, seed + 3) * 0.38

/** The time a still sky is drawn at. A live one moves on from here. */
export const STILL = 1.2

export interface SkyGrid {
  cols: number
  rows: number
  /** Points from the top where the sky stops being solid, and where it is gone. */
  solid: number
  end: number
  /** Where each colour but the last ends, 0 to 1. */
  stops: number[]
  time?: number
}

/** Each cell's index into the sky's colours, or EMPTY. */
export function skyCells({ cols, rows, solid, end, stops, time = STILL }: SkyGrid): Int8Array {
  const cells = new Int8Array(cols * rows).fill(EMPTY)
  for (let j = 0; j < rows; j++) {
    const fade = (j * SKY_CELL - solid) / (end - solid)
    if (fade >= 1) break
    const sway = (noise(j * 0.06 + time, 4, 5) - 0.5) * 0.07
    for (let i = 0; i < cols; i++) {
      if (fade > 0) {
        const n = noise(i * 0.03 + time * 0.5, time * 0.35 + j * 0.02, 3)
        if (1 - fade / (0.42 + 0.58 * Math.min(1, n * 1.35)) <= bayer(i, j)) continue
      }
      const at = i / cols + (bayer(i + 3, j + 5) - 0.5) * 0.1 - sway
      const color = stops.findIndex((s) => at < s)
      cells[j * cols + i] = color < 0 ? stops.length : color
    }
  }
  return cells
}

export const CHART_AWAY = 0
export const CHART_HOME = 1
export const CHART_MIDLINE = 2

/**
 * The fill between the win-chance line and the middle: CHART_AWAY above it, CHART_HOME below, and a dashed
 * CHART_MIDLINE. `home` is the home team's chance over the game, 0 to 1.
 */
export function chanceCells(home: number[], cols: number, rows: number): Int8Array {
  const cells = new Int8Array(cols * rows).fill(EMPTY)
  const middle = Math.round(rows / 2)
  for (let i = 0; i < cols; i++) {
    const away = 1 - home[Math.min(home.length - 1, Math.floor((i / cols) * (home.length - 1)))]
    if (i % 4 < 2) cells[middle * cols + i] = CHART_MIDLINE
    for (let j = 0; j < rows; j++) {
      if (j === middle) continue
      const k = 1 - j / rows
      const strength =
        away > 0.5 && k > 0.5 && k < away ? 0.12 + ((k - 0.5) / (away - 0.5)) * 0.62 : away < 0.5 && k < 0.5 && k > away ? 0.12 + ((0.5 - k) / (0.5 - away)) * 0.62 : 0
      if (strength > bayer(i, j)) cells[j * cols + i] = k > 0.5 ? CHART_AWAY : CHART_HOME
    }
  }
  return cells
}

/** One SVG path per colour index, with neighbouring cells in a row joined. */
export function cellPaths(cells: Int8Array, cols: number, size: number, colors: number): string[] {
  const paths = Array.from({ length: colors }, () => '')
  for (let start = 0; start < cells.length; ) {
    const color = cells[start]
    const rowEnd = (Math.floor(start / cols) + 1) * cols
    let stop = start + 1
    while (stop < rowEnd && cells[stop] === color) stop++
    if (color !== EMPTY) paths[color] += `M${(start % cols) * size} ${Math.floor(start / cols) * size}h${(stop - start) * size}v${size}h${(start - stop) * size}z`
    start = stop
  }
  return paths
}
