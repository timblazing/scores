import { useMemo, useState } from 'react'
import { View } from 'react-native'
import Svg, { Path, Rect, Text as SvgText } from 'react-native-svg'
import { cellPaths, CHART_CELL, chanceCells } from '@/lib/dither'
import type { Game } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { gameColors } from '@/lib/sky'
import { colors, fonts, sizes } from '@/theme'
import { Display, Muted, Text } from '../ui'
import { uniquePlays } from './football'
import { periodLabel } from './teams'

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
  const { previous = [], current } = raw.drives ?? {}
  const plays: Any[] = raw.plays?.length ? raw.plays : uniquePlays([...previous, current].flatMap((d) => d?.plays ?? []))
  return plays.map((p) => ({
    id: String(p.id),
    period: p.period?.number ?? 0,
    clock: p.clock?.displayValue ?? '',
    text: p.text ?? p.type?.text ?? '',
    awayScore: Number(p.awayScore ?? 0),
    homeScore: Number(p.homeScore ?? 0),
  }))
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

const HEIGHT = 190
const MIDLINE = '#66666c'

/** The dots between the line and the middle, one path per colour. Only a new width, colour or play draws it again. */
function Fill({ list, width, away, home }: { list: Moment[]; width: number; away: string; home: string }) {
  const cols = Math.floor(width / CHART_CELL)
  const cells = chanceCells(list.map((m) => m.home), cols, Math.floor(HEIGHT / CHART_CELL))
  const fills = [away, home, MIDLINE]
  return cellPaths(cells, cols, CHART_CELL, fills.length).map((d, i) => <Path key={i} d={d} fill={fills[i]} />)
}

/** Who was winning, all game: away above the middle, home below, each in its sky colour. Drag along it to read a play. */
export function WinChart({ raw, game }: { raw: Any; game: Game }) {
  const { favs } = useFavorites()
  const { away, home } = gameColors(game, favs)
  const [width, setWidth] = useState(0)
  const [touched, setTouched] = useState<number>()
  const { list, chance } = useMemo(() => moments(raw), [raw])
  if (list.length < 2) return null

  const last = list.length - 1
  const x = (i: number) => (i / last) * width
  const points = list.map((m, i) => ({ x: x(i), y: m.home * HEIGHT }))
  // Each period where it starts. ESPN sometimes lists a play out of order, which mustn't start one twice.
  const periods: { i: number; period: number }[] = []
  list.forEach((m, i) => {
    const period = m.play?.period
    if (period && period > (periods.at(-1)?.period ?? 0)) periods.push({ i, period })
  })
  const scoring = new Set<string>((raw.scoringPlays ?? []).map((p: Any) => String(p.id)))
  const pins = placeLabels(
    list.flatMap((m, i) => (m.play && scoring.has(m.play.id) ? [{ ...points[i], text: `${m.play.awayScore}–${m.play.homeScore}` }] : [])),
    points,
    width,
  )
  const cursor = touched === undefined ? undefined : Math.min(touched, last)
  const at = cursor === undefined ? undefined : list[cursor]
  const touch = (locationX: number) => setTouched(Math.max(0, Math.min(last, Math.round((locationX / width) * last))))

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={chance ? `Win chance over the game, now ${chanceText(game, list[last])}` : 'Score margin over the game'}>
      <View
        onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={(e) => touch(e.nativeEvent.locationX)}
        onResponderMove={(e) => touch(e.nativeEvent.locationX)}
        onResponderRelease={() => setTouched(undefined)}
        onResponderTerminate={() => setTouched(undefined)}
        style={{ height: HEIGHT }}
      >
        {width > 0 ? (
          <Svg width={width} height={HEIGHT} pointerEvents="none" style={{ overflow: 'visible' }}>
            <Fill list={list} width={width} away={away} home={home} />
            <Path d={points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('')} fill="none" stroke={colors.ink} strokeWidth={2} strokeLinejoin="round" />
            {pins.map((p) => (
              <Rect key={`${p.text} ${p.x}`} x={p.x - 4.5} y={p.y - 4.5} width={9} height={9} fill={colors.ink} />
            ))}
            {pins.map((p) =>
              p.label ? (
                <SvgText key={`${p.text} ${p.x}`} x={p.label.x} y={p.label.y + 6} textAnchor="middle" fill={colors.ink} fontFamily={fonts.display} fontSize={sizes.period}>
                  {p.text}
                </SvgText>
              ) : null,
            )}
            {cursor !== undefined ? <Path d={`M${x(cursor)} 0V${HEIGHT}`} stroke={colors.mute} /> : null}
          </Svg>
        ) : null}
      </View>
      <View style={{ height: 30, marginTop: 16 }}>
        {at?.play ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Display size={sizes.period}>
              {at.play.awayScore}–{at.play.homeScore}
            </Display>
            <Muted size={sizes.small} numberOfLines={1} style={{ flex: 1 }}>
              {chance ? <Text size={sizes.small}>{chanceText(game, at)} </Text> : null}
              {periodLabel(at.play.period)} {at.play.clock}, {at.play.text}
            </Muted>
          </View>
        ) : width > 0 ? (
          periods.map((p, n) => {
            // Overtimes can be a few plays long; a later one hides the label it would cover.
            const next = periods[n + 1]
            if (next && x(next.i) - x(p.i) < AXIS_LABEL) return null
            return (
              <Muted key={p.period} size={sizes.small} style={{ position: 'absolute', left: Math.min(x(p.i), width - AXIS_LABEL) }}>
                {periodLabel(p.period)}
              </Muted>
            )
          })
        ) : null}
      </View>
    </View>
  )
}

const chanceText = (game: Game, m: Moment) => (m.home > 0.5 ? `${game.home.name} ${Math.round(m.home * 100)}%` : `${game.away.name} ${Math.round((1 - m.home) * 100)}%`)

interface Point {
  x: number
  y: number
}

const LABEL = { width: 46, height: 20 }
const AXIS_LABEL = 30

/** Puts each score by its square where it covers the least line. The latest goes first; one with no room left gets no label. */
function placeLabels(pins: (Point & { text: string })[], line: Point[], width: number) {
  const placed: Point[] = []
  // Points along the line close enough together that a label can't slip between two of them.
  const path = line.flatMap((p, i) => {
    const next = line[i + 1] ?? p
    const steps = Math.ceil(Math.hypot(next.x - p.x, next.y - p.y) / 6) || 1
    return Array.from({ length: steps }, (_, k) => ({ x: p.x + ((next.x - p.x) * k) / steps, y: p.y + ((next.y - p.y) * k) / steps }))
  })
  const near = (a: Point, b: Point, w: number, h: number) => Math.abs(a.x - b.x) < w && Math.abs(a.y - b.y) < h
  return [...pins].reverse().map((pin) => {
    const spots = [22, 40, 58].flatMap((dy) => [0, -26, 26, -48, 48].flatMap((dx) => [-dy, dy].map((d) => ({ x: pin.x + dx, y: pin.y + d, far: Math.abs(dx) / 8 + dy / 6 }))))
    spots.push(...[-38, 38].map((dx) => ({ x: pin.x + dx, y: pin.y, far: 5 })))
    const cost = (s: (typeof spots)[number]) => {
      const outside = s.x < LABEL.width / 2 || s.x > width - LABEL.width / 2 || s.y < 8 || s.y > HEIGHT + 8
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
