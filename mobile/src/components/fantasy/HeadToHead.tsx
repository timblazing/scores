import type { ReactNode } from 'react'
import { Fact, Rows, Section, Sections } from '@/components/ui'
import type { HeadToHeadRecord } from '@/lib/rosteraudit'
import { slotLabel, starterSlots, teamOf, type FantasyLeague, type FantasyPlayer, type FantasyTeam } from '@/lib/sleeper'
import { useHeadToHeadHistory, usePlayerValues, type MatchupPair, type MatchupScore, type Slot } from '@/lib/useFantasy'
import { hasTrends, LineupExtrasProvider, LineupRow } from './LineupRow'
import { RosterAuditCredit } from './RosterAuditCredit'

const POS_ORDER = ['QB', 'RB', 'WR', 'TE', 'K', 'DEF']

function sortBench(bench: Slot[], players: Map<string, FantasyPlayer>) {
  const rank = (s: Slot) => {
    const i = POS_ORDER.indexOf(players.get(s.id)?.position ?? '')
    return i < 0 ? POS_ORDER.length : i
  }
  return [...bench].sort((x, y) => rank(x) - rank(y))
}

interface Props {
  league: FantasyLeague
  pair: MatchupPair
  scoreA: MatchupScore
  scoreB?: MatchupScore
  players: Map<string, FantasyPlayer>
  teams?: FantasyTeam[]
  week: ReactNode
  mine?: boolean
}

/** A matchup under its score: starters side by side, both benches, and the managers' history. */
export function HeadToHead({ league, pair: [a, b], scoreA, scoreB, players, teams, week, mine }: Props) {
  const { data: values } = usePlayerValues(league)
  const { data: series } = useHeadToHeadHistory(league.id, teamOf(teams, a)?.ownerId, teamOf(teams, b)?.ownerId)
  const benchA = sortBench(scoreA.bench, players)
  const benchB = sortBench(scoreB?.bench ?? [], players)
  const longer = benchA.length > benchB.length ? benchA : benchB

  return (
    <LineupExtrasProvider value={{ league: league.id, values }}>
      <Sections>
        <Section title="Starters" note={week}>
          <Rows>
            {starterSlots(league).map((slot, i) => (
              <LineupRow key={i} label={slotLabel(slot)} a={scoreA.starters[i]} b={scoreB?.starters[i]} players={players} />
            ))}
          </Rows>
          {hasTrends([...scoreA.starters, ...(scoreB?.starters ?? [])], values) ? <RosterAuditCredit prefix="▲▼ dynasty value moved this week. " /> : null}
        </Section>
        {longer.length ? (
          <Section title="Bench">
            <Rows>
              {longer.map((s, i) => (
                <LineupRow key={s.id} label="BN" a={benchA[i]} b={benchB[i]} players={players} />
              ))}
            </Rows>
          </Section>
        ) : null}
        {series?.games ? <Series series={series} them={mine ? undefined : { a: teamOf(teams, a), b: teamOf(teams, b) }} /> : null}
      </Sections>
    </LineupExtrasProvider>
  )
}

const average = (scores: number[]) => (scores.reduce((sum, n) => sum + n, 0) / scores.length).toFixed(1)

/** Every meeting between the two managers, newest first, from the left one's side. */
function Series({ series, them }: { series: HeadToHeadRecord; them?: { a?: FantasyTeam; b?: FantasyTeam } }) {
  const { wins, losses, draws, meetings } = series
  const score = `${Math.max(wins, losses)}–${Math.min(wins, losses)}${draws ? `–${draws}` : ''}`
  const leader = them ? `${(wins > losses ? them.a : them.b)?.name ?? 'TBD'} leads` : wins > losses ? 'You lead' : 'You trail'
  return (
    <Section title="All time" note={`${wins === losses ? 'Tied' : leader} ${score}`}>
      <Rows>
        {meetings.length ? <Fact label="Average">{`${average(meetings.map((m) => m.score))}–${average(meetings.map((m) => m.oppScore))}`}</Fact> : null}
        {meetings.slice(0, 5).map((m, i) => (
          <Fact key={i} label={[m.season, m.label].filter(Boolean).join(', ')}>{`${m.won ? 'Won ' : m.score < m.oppScore ? 'Lost ' : ''}${m.score.toFixed(1)}–${m.oppScore.toFixed(1)}`}</Fact>
        ))}
      </Rows>
    </Section>
  )
}
