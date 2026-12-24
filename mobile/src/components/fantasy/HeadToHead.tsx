import type { ReactNode } from 'react'
import { Fact, Section, Sections } from '@/components/ui'
import type { HeadToHeadRecord } from '@/lib/rosteraudit'
import { slotLabel, starterSlots, teamOf, type FantasyLeague, type FantasyPlayer, type FantasyTeam } from '@/lib/sleeper'
import { scoreMatchup, useFantasyPlayers, useHeadToHeadHistory, usePlayerValues, type FantasyWeek, type MatchupPair, type Slot } from '@/lib/useFantasy'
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

/** A matchup under its score: starters side by side, both benches, and the managers' history. */
export function HeadToHead({ league, pair: [a, b], data, week, mine }: { league: FantasyLeague; pair: MatchupPair; data: FantasyWeek; week: ReactNode; mine?: boolean }) {
  const { proj, games } = data
  const teams = data.teams.data
  // Both benches need names, and the week's projections leave some players out.
  const players = useFantasyPlayers([...a.players, ...(b?.players ?? [])], proj.data?.players, !proj.isPending)
  const { data: values } = usePlayerValues(league)
  const { data: series } = useHeadToHeadHistory(league.id, teamOf(teams, a)?.ownerId, teamOf(teams, b)?.ownerId)
  const score = (m: typeof a) => scoreMatchup(m, league, proj.data?.stats, games, players)
  const scoreA = score(a)
  const scoreB = b && score(b)
  const benchA = sortBench(scoreA.bench, players)
  const benchB = sortBench(scoreB?.bench ?? [], players)
  const longer = benchA.length > benchB.length ? benchA : benchB

  return (
    <LineupExtrasProvider value={{ league: league.id, values }}>
      <Sections>
        <Section title="Starters" note={week}>
          {starterSlots(league).map((slot, i) => (
            <LineupRow key={i} label={slotLabel(slot)} a={scoreA.starters[i]} b={scoreB?.starters[i]} players={players} />
          ))}
          {hasTrends([...scoreA.starters, ...(scoreB?.starters ?? [])], values) ? <RosterAuditCredit prefix="▲▼ dynasty value moved this week. " /> : null}
        </Section>
        {longer.length ? (
          <Section title="Bench">
            {longer.map((s, i) => (
              <LineupRow key={s.id} label="BN" a={benchA[i]} b={benchB[i]} players={players} />
            ))}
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
      {meetings.length ? <Fact label="Average">{`${average(meetings.map((m) => m.score))}–${average(meetings.map((m) => m.oppScore))}`}</Fact> : null}
      {meetings.slice(0, 5).map((m, i) => (
        <Fact key={i} label={[m.season, m.label].filter(Boolean).join(', ')}>{`${m.won ? 'Won ' : m.score < m.oppScore ? 'Lost ' : ''}${m.score.toFixed(1)}–${m.oppScore.toFixed(1)}`}</Fact>
      ))}
    </Section>
  )
}
