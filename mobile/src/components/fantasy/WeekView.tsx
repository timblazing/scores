import { useQuery } from '@tanstack/react-query'
import { Link } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { useHeaderInset } from '@/components/Hero'
import { STRIP_HEIGHT, Strip, type StripItem } from '@/components/Strip'
import { Empty, ErrorState, Loading, TABS_HEIGHT, usePullRefresh } from '@/components/ui'
import { getScoreboard } from '@/lib/espn'
import { teamOf, type FantasyLeague, type NflState } from '@/lib/sleeper'
import { scoreMatchup, useFantasyLeague, useFantasyPlayers, useFantasyWeek, useHeadToHeadHistory, useNflState, usePlayerValues, type FantasyWeek, type MatchupPair } from '@/lib/useFantasy'
import { card, colors } from '@/theme'
import { HeadToHead } from './HeadToHead'
import { LineupExtrasProvider } from './LineupRow'
import { Scoreboard } from './Scoreboard'

/** The last week the strip offers: the end of the league's three-week playoffs. */
const lastWeek = (league?: FantasyLeague) => (league ? Math.min(18, league.playoffWeekStart + 2) : 17)

function currentWeek(state: NflState | undefined, last: number) {
  if (!state || state.seasonType === 'pre') return 1
  return state.seasonType === 'regular' ? Math.min(state.week, last) : last
}

/** The week strip plus either my matchup in full or every matchup in the league. */
export function WeekView({ id, mine }: { id: string; mine: boolean }) {
  const inset = useHeaderInset()
  const state = useNflState()
  const league = useFantasyLeague(id)
  const nflWeeks = useQuery({ queryKey: ['sb', 'nfl', 'current'], queryFn: () => getScoreboard('nfl'), staleTime: 5 * 60_000 })
  const [picked, setPicked] = useState<number | null>(null)

  const last = lastWeek(league.data)
  const week = picked ?? currentWeek(state.data, last)
  const items = useMemo<StripItem[]>(() => {
    const dates = new Map((nflWeeks.data?.weeks ?? []).filter((w) => w.seasonType === '2').map((w) => [Number(w.week), w.detail]))
    return Array.from({ length: last }, (_, i) => i + 1).map((n) => ({
      key: String(n),
      top: `Week ${n}`,
      bottom: league.data && n >= league.data.playoffWeekStart ? 'Playoffs' : (dates.get(n) ?? ''),
    }))
  }, [last, league.data, nflWeeks.data])

  const data = useFantasyWeek(id, week)
  const { matchups, teams, pairs, myRoster } = data
  const refresh = usePullRefresh(() => Promise.all([matchups.refetch(), teams.refetch(), state.refetch()]))
  const error = league.error ?? matchups.error ?? teams.error

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        refreshControl={refresh}
        contentContainerStyle={{ paddingHorizontal: 12, paddingTop: TABS_HEIGHT + STRIP_HEIGHT + 16, paddingBottom: 120, gap: 12 }}
      >
        {(league.isPending || matchups.isPending) && <Loading />}
        {error && <ErrorState error={error} retry={() => (matchups.refetch(), league.refetch(), teams.refetch())} />}
        {league.data && matchups.data && !pairs.length && <Empty>No matchups for week {week}.</Empty>}
        {league.data &&
          pairs.length > 0 &&
          (mine ? (
            <MatchupView league={league.data} pair={pairs.find(([a]) => a.rosterId === myRoster)} data={data} />
          ) : (
            pairs.map((pair) => <MatchupCard key={pair[0].rosterId} league={league.data} week={week} pair={pair} data={data} />)
          ))}
      </ScrollView>
      <Strip items={items} itemWidth={84} selected={String(week)} onSelect={(k) => setPicked(Number(k))} top={inset + TABS_HEIGHT} />
    </View>
  )
}

/** Compact scoreboard card for the league's matchup list; tapping it opens the head-to-head. */
function MatchupCard({ league, week, pair: [a, b], data }: { league: FantasyLeague; week: number; pair: MatchupPair; data: FantasyWeek }) {
  const players = data.proj.data?.players ?? new Map()
  const score = (m: typeof a) => scoreMatchup(m, league, data.proj.data?.stats, data.games, players)
  return (
    <Link href={`/matchup/${league.id}/${week}/${a.matchupId ?? `r${a.rosterId}`}` as never} asChild>
      <Pressable>
        {({ pressed }) => (
          <View style={[card, a.rosterId === data.myRoster && { borderWidth: 1, borderColor: colors.lineStrong }, pressed && { opacity: 0.7 }]}>
            <Scoreboard compact a={a} b={b} scoreA={score(a)} scoreB={b && score(b)} teams={data.teams.data} />
          </View>
        )}
      </Pressable>
    </Link>
  )
}

/** One matchup in full, with player details, dynasty values and the managers' history loaded around it. */
export function MatchupView({ league, pair, data }: { league: FantasyLeague; pair?: MatchupPair; data: FantasyWeek }) {
  const { proj, games } = data
  const teams = data.teams.data
  const [a, b] = pair ?? []
  const players = useFantasyPlayers([...(a?.players ?? []), ...(b?.players ?? [])], proj.data?.players, !proj.isPending)
  const values = usePlayerValues(league)
  const series = useHeadToHeadHistory(league.id, teamOf(teams, a)?.ownerId, teamOf(teams, b)?.ownerId)
  if (!a) return <Empty>You don’t have a matchup this week.</Empty>
  const score = (m: typeof a) => scoreMatchup(m, league, proj.data?.stats, games, players)
  return (
    <LineupExtrasProvider value={{ league: league.id, values: values.data }}>
      <HeadToHead league={league} a={a} b={b} scoreA={score(a)} scoreB={b && score(b)} teams={teams} players={players} series={series.data} />
    </LineupExtrasProvider>
  )
}
