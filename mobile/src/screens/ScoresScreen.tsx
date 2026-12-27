import { useQueries } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { Stack } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { AppState, View } from 'react-native'
import { Duel } from '@/components/Duel'
import { GameLink, GameRow } from '@/components/GameRow'
import { Page } from '@/components/Page'
import { Empty, ErrorState, Loading, Muted, Section, Sections, TextButton, usePullRefresh } from '@/components/ui'
import { getScoreboard, getTeamSchedule, LEAGUES, type Game, type LeagueId, type Scoreboard } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { addDays, todayYmd, ymd } from '@/lib/format'
import { buildScoresFeed, dayRefetchMs, dayStaleMs, gameKey, stickyTopGame } from '@/lib/scoresFeed'
import { useSettings } from '@/lib/settings'
import { gameSky } from '@/lib/sky'
import { colors, sizes } from '@/theme'

/** Games shown before "See all". */
const FIRST_GAMES = 4

function LeagueGames({ title, games }: { title: string; games: Game[] }) {
  const [expanded, setExpanded] = useState(false)
  const more = games.length > FIRST_GAMES
  const shown = expanded ? games : games.slice(0, FIRST_GAMES)
  return (
    <Section
      title={title}
      note={
        more ? (
          <TextButton onPress={() => setExpanded(!expanded)} expanded={expanded} label={`${expanded ? 'See less' : 'See all'} ${title} games`}>
            {expanded ? 'See less' : 'See all'}
          </TextButton>
        ) : undefined
      }
    >
      {shown.map((g, i) => (
        <GameRow key={g.id} game={g} dated last={i === shown.length - 1} />
      ))}
    </Section>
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

/** A followed team's live game, the other teams you follow, then a list for each sport. */
export default function ScoresScreen() {
  const { leagues } = useSettings()
  const { favs } = useFavorites()
  const today = todayYmd()
  // Yesterday and today load first; the week ahead (for the next games) follows once they settle.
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
  const schedules = useQueries({
    queries: favs.flatMap((team) => ['2', '3'].map((seasonType) => ({
      queryKey: ['schedule', team.league, team.id, seasonType],
      queryFn: () => getTeamSchedule(team.league, team.id, seasonType),
      staleTime: 5 * 60_000,
      refetchInterval: 5 * 60_000,
    }))),
  })
  const queries = [...near, ...ahead, ...schedules]
  const refresh = usePullRefresh(() => Promise.all(queries.map((r) => r.refetch())))
  const { following, groups } = buildScoresFeed(
    [...near, ...ahead].flatMap((r) => r.data?.games ?? []),
    schedules.flatMap((r) => r.data?.games ?? []),
    favs, leagues, today,
  )
  useScoreTaps(following)

  // Following and the scoreboard need the teams' schedules and today's games; the rest of the week fills in later.
  const loaded = nearSettled && schedules.every((r) => !r.isPending)
  const top = loaded ? stickyTopGame('home', following, favs) : undefined
  const mine = following.filter((g) => g !== top)
  const empty = !following.length && !groups.length
  const settled = loaded && (!empty || ahead.every((r) => !r.isPending))

  const failed = queries.filter((r) => r.isError)
  const retry = () => failed.forEach((r) => r.refetch())

  return (
    <Page sky={top ? gameSky(top, favs) : undefined} refreshControl={refresh}>
      <Stack.Screen options={{ headerShown: false }} />
      {top ? (
        <GameLink game={top}>
          <Duel game={top} />
        </GameLink>
      ) : null}
      <View style={{ height: top ? 26 : 0 }} />
      {settled ? (
        <Sections>
          {mine.length ? (
            <Section title="Following">
              {mine.map((g, i) => (
                <GameRow key={gameKey(g)} game={g} dated star={false} last={i === mine.length - 1} />
              ))}
            </Section>
          ) : null}
          {groups.map((g) => (
            <LeagueGames key={g.league} title={LEAGUES[g.league].name} games={g.games} />
          ))}
        </Sections>
      ) : (
        <Loading />
      )}
      {settled && empty ? failed.length ? <ErrorState error={failed[0].error} retry={retry} /> : <Empty>No games this week.</Empty> : null}
      <View style={{ marginTop: 24, gap: 12 }}>
        {!favs.length && settled && !empty ? <Muted size={sizes.small}>Follow a team to keep its games at the top.</Muted> : null}
        {failed.length > 0 && !empty ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 6 }}>
            <Muted size={sizes.small}>Some games couldn’t load from ESPN.</Muted>
            <TextButton color={colors.ink} onPress={retry}>
              Try again
            </TextButton>
          </View>
        ) : null}
      </View>
    </Page>
  )
}
