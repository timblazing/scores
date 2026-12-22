import { ScrollView } from 'react-native'
import { MatchupView } from '@/components/fantasy/WeekView'
import { ErrorState, Loading, usePullRefresh } from '@/components/ui'
import { useFantasyLeague, useFantasyWeek } from '@/lib/useFantasy'

/** Head-to-head for any matchup in a league, opened from the League list. `matchup` is a matchup id, or `r<rosterId>` for a team without one. */
export default function MatchupScreen({ id, week, matchup }: { id: string; week: number; matchup: string }) {
  const league = useFantasyLeague(id)
  const data = useFantasyWeek(id, week)
  const { matchups, teams } = data
  const refresh = usePullRefresh(() => Promise.all([matchups.refetch(), teams.refetch()]))
  const pair = data.pairs.find(([a]) => matchup === (matchup.startsWith('r') ? `r${a.rosterId}` : String(a.matchupId)))
  const error = league.error ?? matchups.error

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" showsVerticalScrollIndicator={false} refreshControl={refresh} contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 8, paddingBottom: 120, gap: 12 }}>
      {(league.isPending || matchups.isPending) && <Loading />}
      {error && <ErrorState error={error} retry={() => (matchups.refetch(), league.refetch())} />}
      {league.data && matchups.data && <MatchupView league={league.data} pair={pair} data={data} />}
    </ScrollView>
  )
}
