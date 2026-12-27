import { View } from 'react-native'
import type { Game } from '@/lib/espn'
import { isFootball, sentence } from '@/lib/football'
import { colors, sizes } from '@/theme'
import { Display, Empty, Muted, Rows } from '../ui'
import { SplitBar } from './SplitBar'
import { forSide } from './teams'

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

function teamStats(raw: Any, game: Game) {
  const away: Any[] = forSide(raw.boxscore?.teams, game.away)?.statistics ?? []
  const home: Any[] = forSide(raw.boxscore?.teams, game.home)?.statistics ?? []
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

/** Every team stat, the better side in white. Football's are grouped, with the smaller ones under their total. */
export function TeamStats({ raw, game }: { raw: Any; game: Game }) {
  const ts = teamStats(raw, game)
  if (!ts) return <Empty>No team stats yet.</Empty>
  const rows = isFootball(game)
    ? footballRows(ts)
    : ts.all.filter((s) => !/technical|flagrant|team turnovers/i.test(s.label)).map((s): StatRow => ({ key: s.name, label: s.label, a: s.displayValue, h: ts.home(s.name) ?? '–' }))
  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.line }}>
        {[game.away, game.home].map((side) => (
          <Display key={side.id} accessibilityRole="header">
            {side.name}
          </Display>
        ))}
      </View>
      <Rows>
        {rows.map((r) => (
          <StatBar key={r.key} row={r} />
        ))}
      </Rows>
    </View>
  )
}

function StatBar({ row: { key, label, a, h, sub } }: { row: StatRow }) {
  const away = statValue(key, a)
  const home = statValue(key, h)
  const comparable = away + home > 0
  const better = comparable ? (LOWER_IS_BETTER.test(label) ? home - away : away - home) : 0
  const value = (text: string, wins: boolean) => (
    <Display size={sub ? sizes.period : sizes.row} color={wins ? colors.ink : colors.mute}>
      {text}
    </Display>
  )
  return (
    <View style={{ paddingTop: 10, paddingBottom: sub ? 10 : 12, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        {value(a, better >= 0)}
        <Muted size={sizes.small}>{sentence(label)}</Muted>
        {value(h, better <= 0)}
      </View>
      {sub ? null : <SplitBar away={comparable ? away : 0} home={comparable ? home : 0} better={better} />}
    </View>
  )
}
