import clsx from 'clsx'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useSize } from '@/lib/useSize'
import { useReducedMotion } from '@/lib/useMedia'
import { SKY_CELL, SKY_SIZE, skyCells, STILL } from '../../shared/dither'
import type { Sky as SkyColors } from '../../shared/sky'
import { paintCells, PixelCanvas, rgb } from './Pixels'

const FRAME_MS = 125
/** How far the noise moves each second. */
const DRIFT = 0.06

const FADE = { desktop: SKY_SIZE.desktop, phone: SKY_SIZE.phone, back: SKY_SIZE.phoneBack }

/**
 * The page's one band of colour, behind the header. Pages with a back button on phones get the taller one.
 * Only a live sky moves, and not for reduced motion, on a hidden page or once it's scrolled away.
 */
export function Sky({ colors, stops, live, back }: SkyColors & { back?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [box, { width, height }] = useSize<HTMLDivElement>()
  const still = useReducedMotion()
  const cols = Math.ceil(width / SKY_CELL)
  const rows = Math.ceil(height / SKY_CELL)
  const shown = useRef(stops)
  const time = useRef(STILL)
  const moving = live && !still
  const look = `${colors} ${stops}`

  const draw = () => {
    if (!canvas.current || !cols) return
    const size = matchMedia('(min-width: 1024px)').matches ? FADE.desktop : back ? FADE.back : FADE.phone
    // The status bar's inset makes the band taller, all of it solid.
    const inset = height - size.height
    const cells = skyCells({ cols, rows, solid: size.solid + inset, end: size.end + inset, stops: shown.current, time: time.current })
    paintCells(canvas.current, cells, cols, rows, colors.map(rgb))
  }

  useLayoutEffect(() => {
    // A moving seam slides to its new place below. Anything else jumps there.
    if (!moving || shown.current.length !== stops.length) shown.current = stops
    if (!moving) time.current = STILL
    draw()
  }, [look, moving, cols, rows, back])

  useEffect(() => {
    if (!moving) return
    const tick = () => {
      if (document.hidden || scrollY > height) return
      time.current += (DRIFT * FRAME_MS) / 1000
      shown.current = shown.current.map((s, i) => s + (stops[i] - s) * 0.15)
      draw()
    }
    const timer = setInterval(tick, FRAME_MS)
    return () => clearInterval(timer)
  }, [look, moving, cols, rows, back])

  return (
    <div
      ref={box}
      aria-hidden
      data-sky={moving ? 'live' : 'still'}
      className={clsx('absolute inset-x-0 top-0 -z-10 overflow-hidden lg:h-[calc(180px+env(safe-area-inset-top))]', back ? 'h-[calc(168px+env(safe-area-inset-top))]' : 'h-[calc(132px+env(safe-area-inset-top))]')}
    >
      <PixelCanvas ref={canvas} cols={cols} rows={rows} cell={SKY_CELL} />
    </div>
  )
}
