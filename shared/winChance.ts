// The win-chance chart as plain numbers both clients can draw: each play placed by the game clock, so an
// unfinished game leaves the rest of the chart empty.
import { isHalftime, type Game } from './espn'

type Any = any

export interface ChartPlay {
  id: string
  period: number
  clock: string
  text: string
  awayScore: number
  homeScore: number
}

/** One moment: how much of the game was gone (0 to 1), the home team's chance (0 to 1) and the play that led there. */
export interface Moment {
  at: number
  home: number
  play?: ChartPlay
}

export interface WinChance {
  list: Moment[]
  /** False when ESPN has no chances and the line is the score margin instead. */
  chance: boolean
  /** Each period and where it starts, 0 to 1. */
  periods: { period: number; at: number }[]
  /** The moments right after a score. */
  scores: Moment[]
}

/** Every play in order, from basketball's `plays` or football's `drives`. The live drive can be listed twice. */
function chartPlays(raw: Any): ChartPlay[] {
  const { previous = [], current } = raw.drives ?? {}
  const plays: Any[] = raw.plays?.length ? raw.plays : [...previous, current].flatMap((d) => d?.plays ?? [])
  const byId = new Map<string, ChartPlay>()
  for (const p of plays)
    byId.set(String(p.id), {
      id: String(p.id),
      period: p.period?.number ?? 0,
      clock: p.clock?.displayValue ?? '',
      text: p.text ?? p.type?.text ?? '',
      awayScore: Number(p.awayScore ?? 0),
      homeScore: Number(p.homeScore ?? 0),
    })
  return [...byId.values()]
}

/** Seconds in a period. NFL overtime is longer in the playoffs. College overtime has no clock; it gets the room of a third of a quarter. */
function periodLength(game: Game, period: number, playoffs: boolean) {
  if (game.league === 'nba') return period > 4 ? 300 : 720
  if (period <= 4) return 900
  return game.league === 'nfl' ? (playoffs ? 900 : 600) : 300
}

const seconds = (clock: string) => {
  const m = clock.match(/^(\d+):(\d+)/)
  return m ? Number(m[1]) * 60 + Number(m[2]) : /^\d+(\.\d+)?$/.test(clock) ? Number(clock) : undefined
}

/** The longest run of clock times that never goes back, as indexes. ESPN sometimes gives a play a time from nowhere. */
function inOrder(times: (number | undefined)[]): number[] {
  const tails: number[] = []
  const before: number[] = Array(times.length).fill(-1)
  times.forEach((t, i) => {
    if (t === undefined) return
    let lo = 0
    let hi = tails.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (times[tails[mid]]! <= t) lo = mid + 1
      else hi = mid
    }
    before[i] = lo ? tails[lo - 1] : -1
    tails[lo] = i
  })
  const kept: number[] = []
  for (let i = tails.at(-1) ?? -1; i >= 0; i = before[i]) kept.unshift(i)
  return kept
}

/**
 * Seconds gone after each play. College clocks often stand still for a whole drive, so plays that share a
 * time are spread evenly up to the next one. `now` is the clock as it stands.
 */
function elapsed(times: (number | undefined)[], now: number): number[] {
  const known = inOrder(times.map((t) => (t !== undefined && t <= now ? t : undefined)))
  // Only the first play at each time holds it.
  const fixed = known.filter((i, n) => !n || times[i] !== times[known[n - 1]])
  const out: number[] = Array(times.length).fill(0)
  const spread = (from: number, to: number, a: number, b: number) => {
    for (let i = from; i < to; i++) out[i] = a + ((b - a) * (i - from)) / (to - from)
  }
  if (!fixed.length) spread(0, times.length, 0, now)
  else {
    spread(0, fixed[0], 0, times[fixed[0]]!)
    fixed.forEach((i, n) => spread(i, fixed[n + 1] ?? times.length, times[i]!, fixed[n + 1] === undefined ? now : times[fixed[n + 1]]!))
  }
  if (out.length) out[out.length - 1] = now
  return out
}

const scoreChanged = (p: ChartPlay, before?: ChartPlay) => p.homeScore !== (before?.homeScore ?? 0) || p.awayScore !== (before?.awayScore ?? 0)

/** The win chance over the game, or the score margin on the same scale when ESPN has no chances. */
export function winChance(raw: Any, game: Game): WinChance | undefined {
  const plays = chartPlays(raw)
  const chances: { homeWinPercentage: number; playId: string }[] = raw.winprobability ?? []
  const chance = chances.length > 1
  const byId = new Map(plays.map((p) => [p.id, p]))
  let list: { home: number; play?: ChartPlay }[] = chances.map((c) => ({ home: c.homeWinPercentage, play: byId.get(String(c.playId)) }))
  if (!chance) {
    const scores = plays.filter((p, i) => scoreChanged(p, plays[i - 1]))
    const most = Math.max(10, ...scores.map((p) => Math.abs(p.homeScore - p.awayScore)))
    list = scores.map((p) => ({ home: 0.5 + ((p.homeScore - p.awayScore) / most) * 0.48, play: p }))
  }
  if (list.length < 2) return undefined
  // Between scores the margin stands, so the line runs on from the last one to now.
  if (!chance) list.push({ home: list.at(-1)!.home })

  const playoffs = raw.header?.season?.type === 3
  const last = Math.max(4, game.period, ...list.map((m) => m.play?.period ?? 0))
  const starts: number[] = [0]
  for (let p = 1; p <= last; p++) starts[p] = starts[p - 1] + periodLength(game, p, playoffs)
  const total = starts[last]
  const timed = (period: number, clock: string) => {
    // Without a clock, overtime plays only know their period.
    if (period > 4 && game.league === 'cfb') return undefined
    const left = seconds(clock)
    return period && left !== undefined && left <= periodLength(game, period, playoffs) ? starts[period] - left : undefined
  }
  const period = Math.max(1, game.period)
  const now = game.state === 'post' ? total : isHalftime(game) ? starts[2] : (timed(period, game.clock) ?? (starts[period - 1] + starts[period]) / 2)
  const at = elapsed(
    list.map((m, i) => {
      const period = m.play?.period ?? 0
      if (period > 4 && game.league === 'cfb') return list[i - 1]?.play?.period === period ? undefined : starts[period - 1]
      return m.play && timed(period, m.play.clock)
    }),
    now,
  )
  const moments = list.map((m, i): Moment => ({ ...m, at: at[i] / total }))
  const scoring = new Set<string>((raw.scoringPlays ?? []).map((p: Any) => String(p.id)))
  return {
    list: moments,
    chance,
    periods: Array.from({ length: last }, (_, i) => ({ period: i + 1, at: starts[i] / total })),
    scores: moments.filter((m) => m.play && scoring.has(m.play.id)),
  }
}

export interface Point {
  x: number
  y: number
}

/** SVG paths: the line, and the solid areas between it and the middle, away above and home below. */
export function chancePaths(points: Point[], height: number) {
  const mid = height / 2
  const all: Point[] = []
  points.forEach((p, i) => {
    const before = points[i - 1]
    if (before && (before.y - mid) * (p.y - mid) < 0) all.push({ x: before.x + ((p.x - before.x) * (mid - before.y)) / (p.y - before.y), y: mid })
    all.push(p)
  })
  const d = (list: Point[]) => list.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('')
  const area = (keep: (y: number) => number) => `${d([{ x: all[0].x, y: mid }, ...all.map((p) => ({ x: p.x, y: keep(p.y) })), { x: all.at(-1)!.x, y: mid }])}Z`
  return { line: d(points), away: area((y) => Math.min(y, mid)), home: area((y) => Math.max(y, mid)) }
}

/** The moment nearest to a place on the chart, 0 to 1. */
export const nearest = (list: Moment[], at: number) => list.reduce((best, m) => (Math.abs(m.at - at) <= Math.abs(best.at - at) ? m : best))

/** Puts each score by its mark where it covers neither the line, another mark nor another score. The latest goes first; one without room gets no label. */
export function placeScores<T extends Point>(marks: T[], line: Point[], size: { width: number; height: number }, label: { width: number; height: number }) {
  // Points along the line close enough together that a label can't slip between two of them.
  const path = line.flatMap((p, i) => {
    const next = line[i + 1] ?? p
    const steps = Math.ceil(Math.hypot(next.x - p.x, next.y - p.y) / 5) || 1
    return Array.from({ length: steps }, (_, k) => ({ x: p.x + ((next.x - p.x) * k) / steps, y: p.y + ((next.y - p.y) * k) / steps }))
  })
  const near = (a: Point, b: Point, w: number, h: number) => Math.abs(a.x - b.x) < w && Math.abs(a.y - b.y) < h
  const placed: Point[] = []
  return [...marks].reverse().map((mark) => {
    const spot = [15, 24, 34]
      .flatMap((dy) => [0, -14, 14].flatMap((dx) => [-dy, dy].map((d) => ({ x: mark.x + dx, y: mark.y + d }))))
      .find(
        (s) =>
          s.x >= label.width / 2 &&
          s.x <= size.width - label.width / 2 &&
          s.y >= label.height / 2 &&
          s.y <= size.height - label.height / 2 &&
          !path.some((p) => near(p, s, label.width / 2 + 2, label.height / 2 + 2)) &&
          !placed.some((p) => near(p, s, label.width + 4, label.height)) &&
          !marks.some((p) => near(p, s, label.width / 2 + 4, label.height / 2 + 4)),
      )
    if (spot) placed.push(spot)
    return { ...mark, label: spot }
  })
}
