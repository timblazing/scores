import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { useFavorites } from '@/lib/favorites'
import type { Game } from '@/lib/espn'
import { useSize } from '@/lib/useSize'
import { CHART_CELL, chanceCells } from '../../../shared/dither'
import { gameColors } from '../../../shared/sky'
import { paintCells, PixelCanvas, rgb, type Rgb } from '../Pixels'
import { periodLabel } from './period'

type Any = any

interface ChartPlay {
  id: string
  period: number
  clock: string
  text: string
  awayScore: number
  homeScore: number
}

/** Every play in order, from basketball's `plays` or football's `drives`. */
function chartPlays(raw: Any): ChartPlay[] {
  const toPlay = (p: Any): ChartPlay => ({
    id: String(p.id),
    period: p.period?.number ?? 0,
    clock: p.clock?.displayValue ?? '',
    text: p.text ?? p.type?.text ?? '',
    awayScore: Number(p.awayScore ?? 0),
    homeScore: Number(p.homeScore ?? 0),
  })
  if (raw.plays?.length) return raw.plays.map(toPlay)
  // The live drive's plays can also be in `previous`, so keep one of each.
  const { previous = [], current } = raw.drives ?? {}
  const plays: Any[] = [...previous, current].flatMap((d) => d?.plays ?? [])
  return [...new Map(plays.map((p) => [p.id, p])).values()].map(toPlay)
}

/** One moment: the home team's chance, 0 to 1, and the play that led there. */
interface Moment {
  home: number
  play?: ChartPlay
}

const scoreChanged = (p: ChartPlay, before?: ChartPlay) => !before || p.homeScore !== before.homeScore || p.awayScore !== before.awayScore

/** The win chance over the game, or the score margin on the same scale when ESPN has no chances. */
function moments(raw: Any): { list: Moment[]; chance: boolean } {
  const plays = chartPlays(raw)
  const chances: { homeWinPercentage: number; playId: string }[] = raw.winprobability ?? []
  if (chances.length > 1) {
    const byId = new Map(plays.map((p) => [p.id, p]))
    return { list: chances.map((c) => ({ home: c.homeWinPercentage, play: byId.get(String(c.playId)) })), chance: true }
  }
  const scores = plays.filter((p, i) => scoreChanged(p, plays[i - 1]))
  const most = Math.max(10, ...scores.map((p) => Math.abs(p.homeScore - p.awayScore)))
  return { list: scores.map((p) => ({ home: 0.5 + ((p.homeScore - p.awayScore) / most) * 0.48, play: p })), chance: false }
}

const MIDLINE: Rgb = [0x66, 0x66, 0x6c]

/** Who was winning, all game: away above the middle, home below, each in its sky colour. */
export function WinChart({ raw, game }: { raw: Any; game: Game }) {
  const { favs } = useFavorites()
  const { away, home } = gameColors(game, favs)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [box, { width, height }] = useSize<HTMLDivElement>()
  const [hover, setHover] = useState<number>()
  const { list, chance } = useMemo(() => moments(raw), [raw])
  const cols = Math.ceil(width / CHART_CELL)
  const rows = Math.ceil(height / CHART_CELL)
  const enough = list.length > 1

  useLayoutEffect(() => {
    if (!canvas.current || !cols || !enough) return
    const cells = chanceCells(list.map((m) => m.home), cols, rows)
    paintCells(canvas.current, cells, cols, rows, [rgb(away), rgb(home), MIDLINE])
  }, [list, cols, rows, away, home, enough])

  if (!enough) return null

  const last = list.length - 1
  const x = (i: number) => (i / last) * width
  const y = (m: Moment) => m.home * height
  const line = list.map((m, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(m).toFixed(1)}`).join('')
  // Each period where it starts. ESPN sometimes lists a play out of order, which mustn't start one twice.
  const periods: { i: number; period: number }[] = []
  list.forEach((m, i) => {
    const period = m.play?.period
    if (period && period > (periods.at(-1)?.period ?? 0)) periods.push({ i, period })
  })
  const scoring = new Set<string>((raw.scoringPlays ?? []).map((p: Any) => String(p.id)))
  const points = list.map((m, i) => ({ x: x(i), y: y(m) }))
  const pins = placeLabels(
    list.flatMap((m, i) => (m.play && scoring.has(m.play.id) ? [{ ...points[i], text: `${m.play.awayScore}–${m.play.homeScore}` }] : [])),
    points,
    width,
    height,
  )
  const at = hover === undefined ? undefined : list[Math.min(hover, last)]

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setHover(Math.max(0, Math.min(last, Math.round(((e.clientX - r.left) / r.width) * last))))
  }

  return (
    <section aria-label={chance ? 'Win chance' : 'Score margin'}>
      <div ref={box} className="relative h-[190px] touch-pan-y lg:h-[270px]" onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(undefined)}>
        <div className="absolute inset-0 overflow-hidden">
          <PixelCanvas ref={canvas} cols={cols} rows={rows} cell={CHART_CELL} />
        </div>
        <svg role="img" aria-label={summary(game, list[last], chance)} width={width} height={height} className="absolute inset-0 overflow-visible">
          <path d={line} fill="none" stroke="var(--color-ink)" strokeWidth={2} strokeLinejoin="round" />
          {pins.map((p) => (
            <g key={`${p.text} ${p.x}`} fill="var(--color-ink)">
              <rect x={p.x - 4.5} y={p.y - 4.5} width={9} height={9} />
              {p.label && (
                <text x={p.label.x} y={p.label.y} textAnchor="middle" dominantBaseline="central" className="display text-period lg:text-[20px]">
                  {p.text}
                </text>
              )}
            </g>
          ))}
          {hover !== undefined && <path d={`M${x(Math.min(hover, last))} 0V${height}`} stroke="var(--color-mute)" />}
        </svg>
      </div>
      <div className="relative mt-3 h-[30px] text-small text-mute lg:mt-5">
        {at?.play ? (
          <p className="truncate">
            <b className="display mr-2 text-period text-ink">
              {at.play.awayScore}–{at.play.homeScore}
            </b>
            <span className="text-ink">{chance ? chanceText(game, at) : ''}</span> {periodLabel(at.play.period)} {at.play.clock}, {at.play.text}
          </p>
        ) : (
          periods.map((p, n) => {
            // Overtimes can be a few plays long; a later one hides the label it would cover.
            const next = periods[n + 1]
            if (next && x(next.i) - x(p.i) < AXIS_LABEL) return null
            return (
              <span key={p.period} className="absolute" style={{ left: Math.min(x(p.i), width - AXIS_LABEL) }}>
                {periodLabel(p.period)}
              </span>
            )
          })
        )}
      </div>
    </section>
  )
}

const chanceText = (game: Game, m: Moment) => (m.home > 0.5 ? `${game.home.name} ${Math.round(m.home * 100)}%` : `${game.away.name} ${Math.round((1 - m.home) * 100)}%`)

const summary = (game: Game, m: Moment, chance: boolean) => (chance ? `Win chance over the game, now ${chanceText(game, m)}` : 'Score margin over the game')

interface Pin {
  x: number
  y: number
  text: string
}

const LABEL = { width: 46, height: 20 }
const AXIS_LABEL = 30

/** Puts each score by its square where it covers the least line. The latest goes first; one with no room left gets no label. */
function placeLabels(pins: Pin[], line: { x: number; y: number }[], width: number, height: number) {
  const placed: { x: number; y: number }[] = []
  // Points along the line close enough together that a label can't slip between two of them.
  const path = line.flatMap((p, i) => {
    const next = line[i + 1] ?? p
    const steps = Math.ceil(Math.hypot(next.x - p.x, next.y - p.y) / 6) || 1
    return Array.from({ length: steps }, (_, k) => ({ x: p.x + ((next.x - p.x) * k) / steps, y: p.y + ((next.y - p.y) * k) / steps }))
  })
  const near = (a: { x: number; y: number }, b: { x: number; y: number }, w: number, h: number) => Math.abs(a.x - b.x) < w && Math.abs(a.y - b.y) < h
  return pins.toReversed().map((pin) => {
    const spots = [22, 40, 58].flatMap((dy) => [0, -26, 26, -48, 48].flatMap((dx) => [-dy, dy].map((d) => ({ x: pin.x + dx, y: pin.y + d, far: Math.abs(dx) / 8 + dy / 6 }))))
    spots.push(...[-38, 38].map((dx) => ({ x: pin.x + dx, y: pin.y, far: 5 })))
    const cost = (s: (typeof spots)[number]) => {
      const outside = s.x < LABEL.width / 2 || s.x > width - LABEL.width / 2 || s.y < 0 || s.y > height + 14
      const covered = path.filter((p) => near(p, s, LABEL.width / 2 + 2, LABEL.height / 2 + 2)).length
      const taken = placed.filter((p) => near(p, s, LABEL.width, LABEL.height)).length + pins.filter((p) => near(p, s, LABEL.width / 2 + 5, LABEL.height / 2 + 5)).length
      return s.far + covered * 4 + taken * 100 + (outside ? 1000 : 0)
    }
    const best = spots.reduce((a, b) => (cost(b) < cost(a) ? b : a))
    if (placed.some((p) => near(p, best, LABEL.width, LABEL.height))) return { ...pin, label: undefined }
    placed.push(best)
    return { ...pin, label: { x: best.x, y: best.y } }
  })
}
