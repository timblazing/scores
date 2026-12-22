import { StyleSheet, View } from 'react-native'
import { Headshot, Muted, Text } from '@/components/ui'
import { record, teamOf, type FantasyMatchup, type FantasyTeam } from '@/lib/sleeper'
import type { MatchupScore } from '@/lib/useFantasy'
import { colors } from '@/theme'

/** Normal CDF of the projected margin; a rough estimate with 28% team variance, as in sleeper-fantasy-dashboard. */
function winProbability(a: number, b: number) {
  const sd = Math.max(12, 0.28 * Math.hypot(a, b))
  const x = (a - b) / sd / Math.SQRT2
  const t = 1 / (1 + 0.3275911 * Math.abs(x))
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)
  const p = (1 + Math.sign(x) * erf) / 2
  return Math.round(Math.min(0.99, Math.max(0.01, p)) * 100)
}

function TeamColumn({ team, size, width }: { team?: FantasyTeam; size: number; width: number }) {
  return (
    <View style={{ width, alignItems: 'center', gap: 4 }}>
      <Headshot src={team?.avatar} size={size} />
      <Text numberOfLines={2} style={{ fontSize: size > 40 ? 13 : 12, lineHeight: size > 40 ? 15 : 14, fontWeight: '700', textAlign: 'center' }}>
        {team?.name ?? 'TBD'}
      </Text>
      {team ? <Text tnum style={{ fontSize: 11, color: colors.muted, marginTop: -2 }}>{record(team)}</Text> : null}
    </View>
  )
}

function BigPoints({ points, proj, lost, size }: { points?: number; proj?: number; lost?: boolean; size: number }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text tnum numberOfLines={1} adjustsFontSizeToFit style={{ alignSelf: 'stretch', textAlign: 'center', fontSize: size, lineHeight: size * 1.1, fontWeight: '800', letterSpacing: -1, color: lost ? colors.faint : colors.fg }}>
        {points == null ? '–' : points.toFixed(1)}
      </Text>
      {proj != null ? <Text tnum style={{ fontSize: 11, color: colors.muted }}>{proj.toFixed(1)}</Text> : null}
    </View>
  )
}

function Status({ done, live }: { done?: boolean; live?: boolean }) {
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      {done ? (
        <Text style={{ fontSize: 13, fontWeight: '700' }}>Final</Text>
      ) : live ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.live }} />
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.live }}>Live</Text>
        </View>
      ) : null}
      <Text style={{ fontSize: 10, fontWeight: '800', color: colors.muted, paddingHorizontal: 5, paddingVertical: 1, borderWidth: 1, borderColor: colors.faint, borderRadius: 5 }}>VS</Text>
    </View>
  )
}

const tone = (p: number) => (p === 50 ? colors.muted : p > 50 ? colors.win : colors.bad)

/** Tug-of-war win probability: the favorite's share in green, the underdog's in red, a tick at 50%. */
function WinBar({ pct }: { pct: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Text tnum style={{ width: 34, fontSize: 11, fontWeight: '700', color: tone(pct) }}>{pct}%</Text>
      <View style={{ flex: 1, height: 5, borderRadius: 3, overflow: 'hidden' }}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: tone(100 - pct), opacity: 0.65 }]} />
        <View style={{ width: `${pct}%`, height: '100%', borderRadius: 3, backgroundColor: tone(pct) }} />
        <View style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, backgroundColor: colors.muted }} />
      </View>
      <Text tnum style={{ width: 34, fontSize: 11, fontWeight: '700', textAlign: 'right', color: tone(100 - pct) }}>{100 - pct}%</Text>
    </View>
  )
}

interface ScoreboardProps {
  a: FantasyMatchup
  b?: FantasyMatchup
  scoreA: MatchupScore
  scoreB?: MatchupScore
  teams?: FantasyTeam[]
  /** The smaller size used in the league's matchup list. */
  compact?: boolean
}

/** Avatar columns either side of big scores and the status, with the win bar under it. */
export function Scoreboard({ a, b, scoreA, scoreB, teams, compact }: ScoreboardProps) {
  const done = scoreA.done && (scoreB?.done ?? true)
  const live = [...scoreA.starters, ...(scoreB?.starters ?? [])].some((s) => s.game?.state === 'in')
  // Once every starter's game is over the result is known: no odds or projections, and the loser's score is dimmed.
  const projA = done ? undefined : scoreA.projected
  const projB = done ? undefined : scoreB?.projected
  const odds = projA != null && projB != null ? winProbability(projA, projB) : undefined
  const col = compact ? { size: 38, width: 78 } : { size: 48, width: 80 }
  const size = compact ? 26 : 30
  return (
    <View style={{ padding: compact ? 12 : 14, paddingTop: compact ? 14 : 18, gap: compact ? 12 : 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TeamColumn team={teamOf(teams, a)} {...col} />
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 2 }}>
          <BigPoints points={a.points} proj={projA} lost={done && !!b && a.points < b.points} size={size} />
          {/* Absolutely centered so uneven score widths can't push the status off the card's midline. */}
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
            <Status done={done} live={live} />
          </View>
          <View style={{ width: 40 }} />
          <BigPoints points={b?.points} proj={projB} lost={done && !!b && b.points < a.points} size={size} />
        </View>
        {b ? <TeamColumn team={teamOf(teams, b)} {...col} /> : <View style={{ width: col.width, alignItems: 'center' }}><Muted style={{ fontSize: 13 }}>Bye</Muted></View>}
      </View>
      {odds != null ? <WinBar pct={odds} /> : null}
    </View>
  )
}
