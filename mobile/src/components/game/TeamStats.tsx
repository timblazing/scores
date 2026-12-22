import { useId, useState } from 'react'
import { View } from 'react-native'
import Svg, { Defs, Pattern, Rect } from 'react-native-svg'
import type { Game } from '@/lib/espn'
import { isFootball } from '@/lib/football'
import { readable } from '@/lib/format'
import { colors } from '@/theme'
import { Divider, Logo, Muted, Text } from '../ui'
import { entryFor, MoreLink, Section } from './sections'

type Any = any

const num = (s: string) => {
  const m = String(s).match(/-?\d+(\.\d+)?/)
  return m ? Number(m[0]) : NaN
}

const LOWER_IS_BETTER = /turnover|penalt|sack|interception|fumble|foul|lost/i

/** Comparable number for a stat: seconds for possession, a rate for "8-16" efficiencies, yards for penalties. */
function statValue(name: string, v: string) {
  if (name === 'possessionTime') {
    const [m, s] = v.split(':').map(Number)
    return m * 60 + (s || 0)
  }
  if (/Eff$/.test(name)) {
    const [a, b] = v.split('-').map(Number)
    return b ? a / b : 0
  }
  if (name === 'totalPenaltiesYards') return Number(v.split('-')[1])
  return num(v)
}

/** Two-team bar: the away share hatched, the home share solid, like ESPN's team stats. */
export function SplitBar({ share, away, home, height = 8 }: { share: number; away: string; home: string; height?: number }) {
  const [W, setW] = useState(0)
  const id = `h${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const gap = 4
  const aW = Math.max(0, Math.min(1, share)) * (W - gap)
  const hW = W - gap - aW
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
      {W > 0 && (
        <Svg width={W} height={height}>
          <Defs>
            <Pattern id={id} patternUnits="userSpaceOnUse" width={5} height={5} patternTransform="rotate(45)">
              <Rect x={0} y={0} width={2} height={5} fill={away} />
            </Pattern>
          </Defs>
          {aW > 0.5 && (
            <>
              <Rect width={aW} height={height} rx={2} fill={away} opacity={0.28} />
              <Rect width={aW} height={height} rx={2} fill={`url(#${id})`} />
            </>
          )}
          {hW > 0.5 && <Rect x={aW + gap} width={hW} height={height} rx={2} fill={home} />}
        </Svg>
      )}
    </View>
  )
}

function Swatch({ color, hatched }: { color: string; hatched?: boolean }) {
  return (
    <View style={{ width: 14, height: 10 }}>
      {hatched ? <SplitBar share={1} away={color} home={color} height={10} /> : <View style={{ flex: 1, borderRadius: 2, backgroundColor: color }} />}
    </View>
  )
}

function teamStats(raw: Any, game: Game) {
  const away: Any[] = entryFor(raw.boxscore?.teams, game.away)?.statistics ?? []
  const home: Any[] = entryFor(raw.boxscore?.teams, game.home)?.statistics ?? []
  if (!away.length || !home.length) return undefined
  const value = (stats: Any[], name: string): string | undefined => stats.find((s) => s.name === name)?.displayValue
  return {
    /** ESPN lists some basketball stats twice under one label; keeps the first. */
    all: away.filter((s, i) => away.findIndex((x) => x.label === s.label) === i),
    away: (name: string) => value(away, name),
    home: (name: string) => value(home, name),
  }
}

interface StatRow {
  key: string
  label: string
  a: string
  h: string
  sub?: boolean
}

const FOOTBALL_BARS: [string, string][] = [
  ['totalYards', 'Total Yards'],
  ['turnovers', 'Turnovers'],
  ['firstDowns', '1st Downs'],
  ['totalPenaltiesYards', 'Penalties'],
  ['thirdDownEff', '3rd Down'],
  ['fourthDownEff', '4th Down'],
  ['possessionTime', 'Possession'],
]

/** Gamecast team stats: key numbers with a split bar under each. */
export function TeamStatsBars({ raw, game, onMore }: { raw: Any; game: Game; onMore?: () => void }) {
  const ts = teamStats(raw, game)
  if (!ts) return null
  const rows: StatRow[] = isFootball(game)
    ? FOOTBALL_BARS.flatMap(([name, label]) => {
        const a = ts.away(name)
        const h = ts.home(name)
        return a != null && h != null ? [{ key: name, label, a, h }] : []
      })
    : ts.all
        .filter((s) => !/technical|flagrant|team turnovers/i.test(s.label))
        .slice(0, 7)
        .map((s) => ({ key: s.name, label: s.label, a: s.displayValue, h: ts.home(s.name) ?? '-' }))
  const ac = readable(game.away.color)
  const hc = readable(game.home.color)
  return (
    <Section title="Team stats">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Logo src={game.away.logo} size={22} />
          <Swatch color={ac} hatched />
          <Muted style={{ fontSize: 12, fontWeight: '600' }}>{game.away.abbr}</Muted>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Muted style={{ fontSize: 12, fontWeight: '600' }}>{game.home.abbr}</Muted>
          <Swatch color={hc} />
          <Logo src={game.home.logo} size={22} />
        </View>
      </View>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, gap: 16 }}>
        {rows.map((s) => {
          const a = statValue(s.key, s.a)
          const h = statValue(s.key, s.h)
          const ok = !Number.isNaN(a) && !Number.isNaN(h) && a + h > 0
          const lower = LOWER_IS_BETTER.test(s.label)
          const aWins = ok && (lower ? a < h : a > h)
          const hWins = ok && (lower ? h < a : h > a)
          return (
            <View key={s.key}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 7 }}>
                <Text tnum style={{ fontSize: 15, fontWeight: aWins ? '800' : '500', color: aWins ? colors.fg : colors.muted }}>{s.a}</Text>
                <Text style={{ fontSize: 13, fontWeight: '600' }}>{s.label}</Text>
                <Text tnum style={{ fontSize: 15, fontWeight: hWins ? '800' : '500', color: hWins ? colors.fg : colors.muted }}>{s.h}</Text>
              </View>
              <SplitBar share={ok ? a / (a + h) : 0.5} away={ac} home={hc} />
            </View>
          )
        })}
      </View>
      {onMore && <MoreLink label="Full Team Stats" onPress={onMore} />}
    </Section>
  )
}

const FOOTBALL_TABLE: { name: string; label: string; subs?: [string, string][] }[] = [
  { name: 'firstDowns', label: '1st Downs', subs: [['thirdDownEff', '3rd down efficiency'], ['fourthDownEff', '4th down efficiency']] },
  { name: 'totalYards', label: 'Total Yards' },
  { name: 'netPassingYards', label: 'Passing', subs: [['completionAttempts', 'Comp/Att'], ['yardsPerPass', 'Yards per pass'], ['interceptions', 'Interceptions thrown']] },
  { name: 'rushingYards', label: 'Rushing', subs: [['rushingAttempts', 'Rushing Attempts'], ['yardsPerRushAttempt', 'Yards per rush']] },
  { name: 'totalPenaltiesYards', label: 'Penalties' },
  { name: 'turnovers', label: 'Turnovers', subs: [['fumblesLost', 'Fumbles lost'], ['interceptions', 'Interceptions thrown']] },
  { name: 'possessionTime', label: 'Possession' },
]

/** ESPN's grouping first, then whatever stats it leaves out. */
function footballRows(ts: NonNullable<ReturnType<typeof teamStats>>) {
  const rows: StatRow[] = []
  const used = new Set<string>()
  const add = (name: string, label: string, parent?: string) => {
    const a = ts.away(name)
    if (a == null) return false
    used.add(name)
    rows.push({ key: parent ? `${parent}.${name}` : name, label, a, h: ts.home(name) ?? '-', sub: !!parent })
    return true
  }
  for (const group of FOOTBALL_TABLE) {
    if (add(group.name, group.label)) group.subs?.forEach(([name, label]) => add(name, label, group.name))
  }
  for (const s of ts.all) if (!used.has(s.name)) add(s.name, s.label)
  return rows
}

/** Team Stats tab: every team stat, football grouped like ESPN (sub-stats indented under their total). */
export function TeamStatsTable({ raw, game }: { raw: Any; game: Game }) {
  const ts = teamStats(raw, game)
  if (!ts) return null
  const rows = isFootball(game) ? footballRows(ts) : ts.all.map((s): StatRow => ({ key: s.name, label: s.label, a: s.displayValue, h: ts.home(s.name) ?? '-' }))
  return (
    <Section title="Team stats" divider={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 8 }}>
        <View style={{ flex: 1 }} />
        <View style={{ width: 64, alignItems: 'center' }}>
          <Logo src={game.away.logo} size={22} />
        </View>
        <View style={{ width: 64, alignItems: 'center' }}>
          <Logo src={game.home.logo} size={22} />
        </View>
      </View>
      {rows.map((r) => (
        <View key={r.key}>
          {!r.sub && <Divider />}
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: r.sub ? 7 : 11, paddingLeft: r.sub ? 32 : 16 }}>
            <Text style={{ flex: 1, fontSize: r.sub ? 13 : 14, fontWeight: r.sub ? '400' : '600', color: r.sub ? colors.muted : colors.fg }}>{r.label}</Text>
            <Text tnum style={{ width: 64, textAlign: 'center', fontSize: r.sub ? 13 : 14, fontWeight: r.sub ? '400' : '700', color: r.sub ? colors.muted : colors.fg }}>{r.a}</Text>
            <Text tnum style={{ width: 64, textAlign: 'center', fontSize: r.sub ? 13 : 14, fontWeight: r.sub ? '400' : '700', color: r.sub ? colors.muted : colors.fg }}>{r.h}</Text>
          </View>
        </View>
      ))}
      <View style={{ height: 6 }} />
    </Section>
  )
}
