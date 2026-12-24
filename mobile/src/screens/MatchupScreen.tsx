import { useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { FantasyDuel } from '@/components/fantasy/FantasyDuel'
import { HeadToHead } from '@/components/fantasy/HeadToHead'
import { Page } from '@/components/Page'
import { Empty, ErrorState, Loading, usePullRefresh } from '@/components/ui'
import { matchupSky } from '@/lib/fantasyMatchup'
import { scoreMatchup, useFantasyLeague, useFantasyWeek } from '@/lib/useFantasy'
import { SECTION_GAP } from '@/theme'

/** Any matchup in a league, opened from the League list. `id` is a matchup id, or `r<rosterId>` for a team without one. */
export default function MatchupScreen() {
  const { league: leagueId, week, id } = useLocalSearchParams<{ league: string; week: string; id: string }>()
  const league = useFantasyLeague(leagueId)
  const data = useFantasyWeek(leagueId, Number(week))
  const { matchups, teams } = data
  const refresh = usePullRefresh(() => Promise.all([matchups.refetch(), teams.refetch()]))
  const pair = data.pairs.find(([a]) => id === (id.startsWith('r') ? `r${a.rosterId}` : String(a.matchupId)))
  const error = league.error ?? matchups.error
  const players = data.proj.data?.players ?? new Map()
  const [scoreA, scoreB] = (pair ?? []).map((m) => m && league.data && scoreMatchup(m, league.data, data.proj.data?.stats, data.games, players))
  const mine = pair?.[0].rosterId === data.myRoster

  return (
    <Page sky={matchupSky(scoreA, scoreB, players)} bar refreshControl={refresh}>
      {error ? <ErrorState error={error} retry={() => (matchups.refetch(), league.refetch())} from="Sleeper" /> : league.isPending || matchups.isPending ? <Loading /> : null}
      {league.data && matchups.data && !pair ? <Empty>This matchup isn’t there any more.</Empty> : null}
      {league.data && pair && scoreA ? (
        <>
          <FantasyDuel mine={mine} a={pair[0]} b={pair[1]} scoreA={scoreA} scoreB={scoreB} teams={teams.data} />
          <View style={{ height: SECTION_GAP }} />
          <HeadToHead mine={mine} league={league.data} pair={pair} data={data} week={`Week ${week}`} />
        </>
      ) : null}
    </Page>
  )
}
