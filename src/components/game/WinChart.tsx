import { useMemo, useState } from 'react'
import type { Game, Side } from '@/lib/espn'
import { Card, Segmented } from '../ui'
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

const NONE: never[] = []
const W = 600
const H = 200
const PAD = 8

/** Win probability over the game, or the score margin when ESPN has no probabilities. */
export function WinChart({ raw, game }: { raw: Any; game: Game }) {
  const { home, away } = game
  const winprob: { homeWinPercentage: number; playId: string }[] = raw.winprobability ?? NONE
  const plays = useMemo(() => chartPlays(raw), [raw])
  const hasProb = winprob.length > 1
  const [mode, setMode] = useState<'prob' | 'flow'>(hasProb ? 'prob' : 'flow')
  const [hover, setHover] = useState<number | null>(null)

  const byId = useMemo(() => new Map(plays.map((p) => [p.id, p])), [plays])

  // Series value is the home team's share in [-1, 1]: win prob mapped, or score margin normalized.
  const series = useMemo(() => {
    if (mode === 'prob')
      return winprob.map((w) => ({ v: w.homeWinPercentage * 2 - 1, raw: w.homeWinPercentage, play: byId.get(w.playId) }))
    const pts = plays.filter((p, i) => i === 0 || p.homeScore !== plays[i - 1].homeScore || p.awayScore !== plays[i - 1].awayScore)
    const max = Math.max(10, ...pts.map((p) => Math.abs(p.homeScore - p.awayScore)))
    return pts.map((p) => ({ v: (p.homeScore - p.awayScore) / max, raw: p.homeScore - p.awayScore, play: p }))
  }, [mode, winprob, plays, byId])

  if (series.length < 2) return null

  const x = (i: number) => (i / (series.length - 1)) * W
  const y = (v: number) => H / 2 - v * (H / 2 - PAD)
  const line = series.map((s, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(s.v).toFixed(1)}`).join('')
  const area = `${line}L${W},${H / 2}L0,${H / 2}Z`

  // Period boundaries
  const marks: { i: number; p: number }[] = []
  series.forEach((s, i) => {
    const p = s.play?.period
    if (p && (!marks.length || marks[marks.length - 1].p !== p)) marks.push({ i, p })
  })

  const cur = series[hover ?? series.length - 1]

  const label = (s: (typeof series)[number], side: 'home' | 'away') => {
    if (mode === 'prob') {
      const p = side === 'home' ? s.raw : 1 - s.raw
      return `${(p * 100).toFixed(p > 0.995 || p < 0.005 ? 0 : 1)}%`
    }
    const m = side === 'home' ? s.raw : -s.raw
    return m > 0 ? `+${m}` : m === 0 ? 'Tied' : ''
  }

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const i = Math.round(((e.clientX - r.left) / r.width) * (series.length - 1))
    setHover(Math.max(0, Math.min(series.length - 1, i)))
  }

  return (
    <Card
      title={mode === 'prob' ? 'Win probability' : 'Game flow'}
      action={
        hasProb && (
          <Segmented
            className="w-[168px] [&_button]:h-6 [&_button]:px-2 [&_button]:text-[12px]"
            value={mode}
            onChange={(m) => {
              setMode(m)
              setHover(null)
            }}
            options={[
              { value: 'prob', label: 'Win %' },
              { value: 'flow', label: 'Margin' },
            ]}
          />
        )
      }
    >
      <div className="px-4 pb-4">
        <div className="mb-3 flex items-end justify-between">
          <Stat side={away} value={label(cur, 'away')} />
          <div className="min-w-0 px-2 text-center font-mono text-[11px] text-ink-muted">{cur.play ? `${periodLabel(game.league, cur.play.period)} · ${cur.play.clock}` : ''}</div>
          <Stat side={home} value={label(cur, 'home')} right />
        </div>
        <div className="relative">
          <span className="pointer-events-none absolute top-1 left-1.5 font-mono text-[10px] text-ink-muted">{home.abbr}</span>
          <span className="pointer-events-none absolute bottom-1 left-1.5 font-mono text-[10px] text-ink-muted">{away.abbr}</span>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            className="h-32 w-full touch-none lg:h-48"
            onPointerMove={onMove}
            onPointerDown={onMove}
            onPointerLeave={() => setHover(null)}
            role="img"
            aria-label={mode === 'prob' ? 'Win probability chart' : 'Score margin chart'}
          >
            <defs>
              <linearGradient id="wc-fill" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2={H}>
                <stop offset="0" stopColor="var(--color-ink)" stopOpacity="0.22" />
                <stop offset="0.5" stopColor="var(--color-ink)" stopOpacity="0" />
                <stop offset="1" stopColor="var(--color-ink)" stopOpacity="0.22" />
              </linearGradient>
            </defs>
            {marks.slice(1).map((m) => (
              <line key={m.i} x1={x(m.i)} x2={x(m.i)} y1={0} y2={H} stroke="var(--color-line-strong)" vectorEffect="non-scaling-stroke" />
            ))}
            <line x1={0} x2={W} y1={H / 2} y2={H / 2} stroke="var(--color-ink-faint)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
            <path d={area} fill="url(#wc-fill)" />
            <path d={line} fill="none" stroke="var(--color-ink)" strokeWidth={1.75} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            {hover != null && <line x1={x(hover)} x2={x(hover)} y1={0} y2={H} stroke="var(--color-ink-muted)" vectorEffect="non-scaling-stroke" />}
          </svg>
        </div>
        <div className="relative mt-1.5 h-4 font-mono text-[10px] text-ink-muted">
          {marks.map((m) => (
            <span key={m.i} className="absolute" style={{ left: `${(m.i / (series.length - 1)) * 100}%` }}>
              {periodLabel(game.league, m.p)}
            </span>
          ))}
        </div>
        <p className="mt-3 min-h-10 text-[13px] leading-snug text-ink-soft">
          {cur.play ? (
            <>
              <span className="mr-2 font-mono text-[12px] text-ink">
                {cur.play.awayScore}-{cur.play.homeScore}
              </span>
              {cur.play.text}
            </>
          ) : null}
        </p>
      </div>
    </Card>
  )
}

function Stat({ side, value, right }: { side: Side; value: string; right?: boolean }) {
  return (
    <div className={right ? 'text-right' : ''}>
      <div className="font-mono text-[22px] leading-none font-medium tracking-[-0.03em]">{value || '\u00a0'}</div>
      <div className="mt-1 text-[12px] text-ink-soft">{side.abbr}</div>
    </div>
  )
}
