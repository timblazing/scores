import { Link } from 'expo-router'
import { Pressable, View } from 'react-native'
import { Avatar, Display, Muted, Text } from '@/components/ui'
import { isFinal, winChance } from '@/lib/fantasyMatchup'
import { record, teamOf, type FantasyLeague, type FantasyMatchup, type FantasyTeam } from '@/lib/sleeper'
import type { MatchupScore } from '@/lib/useFantasy'
import { ruled, sizes } from '@/theme'

interface Props {
  a: FantasyMatchup
  b?: FantasyMatchup
  scoreA: MatchupScore
  scoreB?: MatchupScore
  teams?: FantasyTeam[]
}

const points = (m: FantasyMatchup) => m.points.toFixed(1)
const lost = (m: FantasyMatchup, other: FantasyMatchup | undefined, final: boolean) => final && !!other && m.points < other.points

/** The matchup at the top of its page: you on the left. Once every starter has played, the lower score is dimmed. */
export function FantasyDuel({ a, b, scoreA, scoreB, teams, mine }: Props & { mine?: boolean }) {
  const final = isFinal(scoreA, scoreB)
  const chance = winChance(scoreA, scoreB)
  const side = (m: FantasyMatchup | undefined, other: FantasyMatchup | undefined, score?: MatchupScore) => {
    const team = teamOf(teams, m)
    return (
      <View style={{ flex: 1, alignItems: 'center', gap: 6, paddingHorizontal: 4, opacity: m && lost(m, other, final) ? 0.5 : 1 }}>
        <Avatar src={team?.avatar} size={64} />
        <Display numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} size={sizes.points}>
          {m ? (team?.name ?? 'TBD') : 'Bye'}
        </Display>
        {m ? <Display size={sizes.score}>{points(m)}</Display> : null}
        <Muted numberOfLines={1}>{final ? team && record(team) : score?.done ? 'all played' : score?.projected != null ? `proj ${score.projected.toFixed(1)}` : ''}</Muted>
      </View>
    )
  }
  const about = final ? 'Final' : chance != null ? `${mine ? '' : `${teamOf(teams, a)?.name ?? 'TBD'}, `}${chance}% to win` : ''
  return (
    <View>
      <View style={{ flexDirection: 'row' }}>
        {side(a, b, scoreA)}
        {side(b, a, scoreB)}
      </View>
      {about ? (
        <Muted numberOfLines={1} style={{ textAlign: 'center', marginTop: 8 }}>
          {about}
        </Muted>
      ) : null}
    </View>
  )
}

/** A matchup in the league's list: both teams, and how it's going for the top one. */
export function MatchupRow({ league, week, a, b, scoreA, scoreB, teams, last }: Props & { league: FantasyLeague; week: number; last?: boolean }) {
  const final = isFinal(scoreA, scoreB)
  const chance = winChance(scoreA, scoreB)
  return (
    <Link href={`/matchup/${league.id}/${week}/${a.matchupId ?? `r${a.rosterId}`}`} asChild>
      <Pressable>
        <View style={[{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }, !last && ruled]}>
          <View style={{ flex: 1, gap: 6 }}>
            {(b ? [a, b] : [a]).map((m) => {
              const team = teamOf(teams, m)
              return (
                <View key={m.rosterId} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, opacity: lost(m, m === a ? b : a, final) ? 0.5 : 1 }}>
                  <Avatar src={team?.avatar} />
                  <Display numberOfLines={1} style={{ flex: 1 }}>
                    {team?.name ?? 'TBD'}
                  </Display>
                  <Display size={sizes.points}>{points(m)}</Display>
                </View>
              )
            })}
          </View>
          <View style={{ width: 78, alignItems: 'flex-end' }}>
            <Text strong>{!b ? 'Bye' : chance != null ? `${chance}%` : final ? 'Final' : ''}</Text>
            {b && chance != null ? (
              <Muted size={sizes.small} style={{ marginTop: 2 }}>
                to win
              </Muted>
            ) : null}
          </View>
        </View>
      </Pressable>
    </Link>
  )
}
