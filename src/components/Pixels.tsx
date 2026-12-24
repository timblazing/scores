import type { Ref } from 'react'

export type Rgb = [number, number, number]

export const rgb = (hex: string): Rgb => {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Paints a grid of colour indexes at one canvas pixel per cell. CSS scales the canvas up. */
export function paintCells(canvas: HTMLCanvasElement, cells: Int8Array, cols: number, rows: number, colors: Rgb[]) {
  if (canvas.width !== cols) canvas.width = cols
  if (canvas.height !== rows) canvas.height = rows
  const context = canvas.getContext('2d')
  if (!context) return
  const image = context.createImageData(cols, rows)
  cells.forEach((c, i) => {
    const color = colors[c]
    if (color) image.data.set([...color, 255], i * 4)
  })
  context.putImageData(image, 0, 0)
}

/** A canvas whose pixels are square cells `cell` points wide, clipped to its parent. */
export const PixelCanvas = ({ ref, cols, rows, cell }: { ref: Ref<HTMLCanvasElement>; cols: number; rows: number; cell: number }) => (
  <canvas ref={ref} aria-hidden className="block max-w-none [image-rendering:pixelated]" style={{ width: cols * cell, height: rows * cell }} />
)
