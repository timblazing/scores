import { useQueries } from '@tanstack/react-query'
import { Stack } from 'expo-router'
import * as Haptics from 'expo-haptics'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AppState, Pressable, ScrollView, View } from 'react-native'
import { GameList } from '@/components/GameRow'
import { Empty, ErrorState, Loading, Text, usePullRefresh } from '@/components/ui'
import { getScoreboard, getTeamSchedule, LEAGUES, type Game, type LeagueId, type Scoreboard } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { buildScoresFeed, dayRefetchMs, dayStaleMs } from '@/lib/scoresFeed'
import { addDays, todayYmd, ymd } from '@/lib/format'
import { useSettings } from '@/lib/settings'
import { colors } from '@/theme'

const INITIAL_GAMES = 3

function Group({ title, games, children }: { title: string; games: Game[]; children?: ReactNode }) {
  const [expanded, setExpanded] = useState(false)
  const canExpand = games.length > INITIAL_GAMES
  return (
    <GameList
      games={expanded ? games : games.slice(0, INITIAL_GAMES)}
      showDay
      header={
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 36 }}>
          <Text accessibilityRole="header" style={{ flex: 1, fontSize: 13, fontWeight: '600', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.4 }}>{title}</Text>
          {canExpand && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${expanded ? 'See less' : 'See more'} ${title} games`}
              accessibilityState={{ expanded }}
              onPress={() => setExpanded((value) => !value)}
              style={({ pressed }) => ({ minHeight: 44, paddingLeft: 12, justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}
            >
              <Text style={{ fontSize: 13, fontWeight: '500', color: colors.muted }}>{expanded ? 'See less' : 'See more'}</Text>
            </Pressable>
          )}
        </View>
      }
      footer={children}
    />
  )
}

/** After the app returns to the foreground, score changes for this long only update the baseline (no tap). */
const RESUME_QUIET_MS = 10_000

/**
 * A success tap when a followed team's live game changes score while the app is open (Scores keeps polling under
 * other tabs). Polling pauses in the background, so the refetch on return can bring changes that happened while
 * the app was closed; those don't tap.
 */
function useScoreTaps(games: Game[]) {
  const seen = useRef(new Map<string, string>())
  const resumedAt = useRef(0)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') resumedAt.current = Date.now()
    })
    return () => sub.remove()
  }, [])
  const key = games.filter((g) => g.state === 'in').map((g) => `${g.league}:${g.id}=${g.away.score}-${g.home.score}`).join('|')
  useEffect(() => {
    let changed = false
    for (const part of key ? key.split('|') : []) {
      const [id, score] = part.split('=')
      const before = seen.current.get(id)
      if (before !== undefined && before !== score) changed = true
      seen.current.set(id, score)
    }
    if (changed && Date.now() - resumedAt.current > RESUME_QUIET_MS) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
  }, [key])
}

export default function ScoresScreen() {
  const { leagues } = useSettings()
  const { favs } = useFavorites()
  const today = todayYmd()
  // Yesterday and today load first; the week ahead (for Following's next matchups) follows once they settle.
  const days = Array.from({ length: 9 }, (_, i) => ymd(addDays(new Date(), i - 1)))
  const feedLeagues = [...new Set([...leagues, ...favs.map((f) => f.league)])]
  const dayQuery = (league: LeagueId, date: string, enabled = true) => ({
    queryKey: ['sb', league, 'day', date],
    queryFn: () => getScoreboard(league, { date }),
    enabled,
    staleTime: dayStaleMs(date, today),
    refetchInterval: (q: { state: { data?: Scoreboard } }) => dayRefetchMs(date, today, q.state.data?.games),
  })
  const near = useQueries({ queries: feedLeagues.flatMap((league) => days.filter((d) => d <= today).map((date) => dayQuery(league, date))) })
  const nearSettled = near.every((r) => !r.isPending)
  const ahead = useQueries({ queries: feedLeagues.flatMap((league) => days.filter((d) => d > today).map((date) => dayQuery(league, date, nearSettled))) })
  const results = [...near, ...ahead]

  const schedules = useQueries({
    queries: favs.flatMap((team) => ['2', '3'].map((seasonType) => ({
      queryKey: ['schedule', team.league, team.id, seasonType],
      queryFn: () => getTeamSchedule(team.league, team.id, seasonType),
      staleTime: 5 * 60_000,
      refetchInterval: 5 * 60_000,
    }))),
  })
  const queries = [...results, ...schedules]
  const refresh = usePullRefresh(() => Promise.all(queries.map((r) => r.refetch())))
  const { following, groups, unscheduled } = buildScoresFeed(
    results.flatMap((r) => r.data?.games ?? []),
    schedules.flatMap((r) => r.data?.games ?? []),
    favs, leagues, today,
  )
  useScoreTaps(following)
  const retry = () => queries.forEach((r) => r.isError && r.refetch())
  // A whole-page error only when nothing loaded; otherwise show what did, with a note.
  const failed = queries.filter((r) => r.isError)
  const loaded = queries.some((r) => r.data)
  const pending = near.some((r) => r.isPending) || (favs.length > 0 && schedules.some((r) => r.isPending))

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" showsVerticalScrollIndicator={false} refreshControl={refresh} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 120, gap: 16 }}>
        {failed.length > 0 && !loaded && !pending && <ErrorState error={failed[0].error} retry={retry} />}
        <Group title="Following" games={following}>
          {!favs.length && <Empty>Follow teams in Settings to see their next games here.</Empty>}
          {favs.length > 0 && !following.length && pending && <Loading />}
          {!pending && !schedules.some((r) => r.isError) && unscheduled.length > 0 && <Empty>{unscheduled.map((f) => f.name).join(', ')} · Awaiting the next scheduled game.</Empty>}
        </Group>
        {!groups.length && pending && <Loading />}
        {groups.map((group) => <Group key={group.league} title={LEAGUES[group.league].name} games={group.games} />)}
        {failed.length > 0 && loaded && <PartialError count={failed.length} retry={retry} />}
      </ScrollView>
    </>
  )
}

function PartialError({ count, retry }: { count: number; retry: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Tries the failed requests again"
      onPress={retry}
      style={({ pressed }) => ({ minHeight: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}
    >
      <Text style={{ fontSize: 13, color: colors.muted, textAlign: 'center' }}>
        {count === 1 ? 'Some games' : `${count} requests`} couldn’t load from ESPN. <Text style={{ fontSize: 13, fontWeight: '600', color: colors.fg }}>Try again</Text>
      </Text>
    </Pressable>
  )
}
