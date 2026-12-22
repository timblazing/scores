import { View } from 'react-native'
import { Card, Divider, Muted, Text } from '@/components/ui'
import type { HeadToHeadRecord } from '@/lib/rosteraudit'
import { slotLabel, starterSlots, teamOf, type FantasyLeague, type FantasyMatchup, type FantasyPlayer, type FantasyTeam } from '@/lib/sleeper'
import type { MatchupScore, Slot } from '@/lib/useFantasy'
import { card, colors } from '@/theme'
import { LineupRow, useHasTrends } from './LineupRow'
import { RosterAuditCredit } from './RosterAuditCredit'
import { Scoreboard } from './Scoreboard'

const POS_ORDER = ['QB', 'RB', 'WR', 'TE', 'K', 'DEF']

function sortBench(bench: Slot[], players: Map<string, FantasyPlayer>) {
  const rank = (s: Slot) => {
    const i = POS_ORDER.indexOf(players.get(s.id)?.position ?? '')
    return i < 0 ? POS_ORDER.length : i
  }
  return [...bench].sort((x, y) => rank(x) - rank(y))
}

const rowsStyle = { paddingHorizontal: 8, paddingBottom: 10, gap: 4 }

interface HeadToHeadProps {
  league: FantasyLeague
  a: FantasyMatchup
  b?: FantasyMatchup
  scoreA: MatchupScore
  scoreB?: MatchupScore
  teams?: FantasyTeam[]
  players: Map<string, FantasyPlayer>
  /** All-time series from a's side, when RosterAudit has the league's history. */
  series?: HeadToHeadRecord
}

/** Full head-to-head: score card, starters side by side, then both benches. */
export function HeadToHead({ league, a, b, scoreA, scoreB, teams, players, series }: HeadToHeadProps) {
  const hasTrends = useHasTrends([...scoreA.starters, ...(scoreB?.starters ?? [])])
  const benchA = sortBench(scoreA.bench, players)
  const benchB = sortBench(scoreB?.bench ?? [], players)
  const benchRows = Math.max(benchA.length, benchB.length)

  return (
    <>
      <View style={card}>
        <Scoreboard a={a} b={b} scoreA={scoreA} scoreB={scoreB} teams={teams} />
      </View>
      <Card title="Starters">
        <View style={rowsStyle}>
          {starterSlots(league).map((slot, i) => (
            <LineupRow key={i} label={slotLabel(slot)} a={scoreA.starters[i]} b={scoreB?.starters[i]} players={players} />
          ))}
        </View>
        {hasTrends && (
          <View style={{ paddingHorizontal: 16, paddingTop: 2, paddingBottom: 12 }}>
            <RosterAuditCredit prefix="▲▼ dynasty value moved this week. " />
          </View>
        )}
      </Card>
      {benchRows > 0 && (
        <Card title="Bench">
          <View style={rowsStyle}>
            {Array.from({ length: benchRows }, (_, i) => (
              <LineupRow key={i} label="BN" a={benchA[i]} b={benchB[i]} players={players} />
            ))}
          </View>
        </Card>
      )}
      {series && series.games > 0 ? <SeriesCard series={series} teamA={teamOf(teams, a)} teamB={teamOf(teams, b)} /> : null}
    </>
  )
}

/** All-time head-to-head between the two managers, newest meeting first. */
function SeriesCard({ series, teamA, teamB }: { series: HeadToHeadRecord; teamA?: FantasyTeam; teamB?: FantasyTeam }) {
  const { wins, losses, draws } = series
  const score = `${Math.max(wins, losses)}–${Math.min(wins, losses)}${draws ? `–${draws}` : ''}`
  const summary = wins === losses ? `Tied ${score}` : `${(wins > losses ? teamA : teamB)?.name ?? 'TBD'} leads ${score}`
  return (
    <Card title="All-time series" action={<Muted style={{ fontSize: 13, flexShrink: 1, marginLeft: 12 }} numberOfLines={1}>{summary}</Muted>}>
      {series.meetings.slice(0, 5).map((m, i) => (
        <View key={i}>
          <Divider />
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 }}>
            <Muted style={{ flex: 1, fontSize: 13 }}>
              {m.season} {m.label}
            </Muted>
            <Text tnum style={{ fontSize: 14, fontWeight: m.won ? '600' : '400', color: m.won ? colors.fg : colors.muted }}>
              {m.score.toFixed(2)}
            </Text>
            <Muted style={{ fontSize: 13, paddingHorizontal: 8 }}>–</Muted>
            <Text tnum style={{ fontSize: 14, fontWeight: m.won ? '400' : '600', color: m.won ? colors.muted : colors.fg }}>
              {m.oppScore.toFixed(2)}
            </Text>
          </View>
        </View>
      ))}
    </Card>
  )
}
