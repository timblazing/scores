import type { ReactNode } from 'react'
import { View } from 'react-native'
import { Rule, Section, Sections } from '@/components/ui'
import type { FantasyLeague } from '@/lib/sleeper'
import { scoreMatchup, useTitleHunt, type FantasyWeek, type MatchupPair } from '@/lib/useFantasy'
import { MatchupRow } from './FantasyDuel'

/** Every matchup in the league's week. In the playoffs, the ones that no longer matter come last. */
export function LeagueWeek({ league, week, round, data, children }: { league: FantasyLeague; week: number; round?: number; data: FantasyWeek; children: ReactNode }) {
  const { data: hunt } = useTitleHunt(league.id, round)
  const isOut = ([a, b]: MatchupPair) => !!hunt?.length && !hunt.includes(a.rosterId) && !(b && hunt.includes(b.rosterId))
  const out = round ? data.pairs.filter(isOut) : []
  const players = data.proj.data?.players ?? new Map()
  const score = (m: MatchupPair[0]) => scoreMatchup(m, league, data.proj.data?.stats, data.games, players)
  const main = data.pairs.filter((p) => !out.includes(p))
  const row = (pair: MatchupPair, last: boolean) => {
    const [a, b] = pair
    return <MatchupRow key={a.rosterId} league={league} week={week} a={a} b={b} scoreA={score(a)} scoreB={b && score(b)} teams={data.teams.data} last={last} />
  }
  return (
    <Sections>
      <View>
        {children}
        <Rule />
        {main.map((p, i) => row(p, i === main.length - 1))}
      </View>
      {out.length ? <Section title="Consolation">{out.map((p, i) => row(p, i === out.length - 1))}</Section> : null}
    </Sections>
  )
}
