import { useQueries } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { Stack } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { AppState, View } from 'react-native'
import { Duel } from '@/components/Duel'
import { GameLink, GameRow } from '@/components/GameRow'
import { Page } from '@/components/Page'
import { QUIET_SKY } from '@/components/Sky'
import { Empty, ErrorState, Loading, Muted, Section, Sections, TextButton, usePullRefresh } from '@/components/ui'
import { getScoreboard, getTeamSchedule, LEAGUE_TITLES, type Game, type LeagueId, type Scoreboard } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { addDays, todayYmd, ymd } from '@/lib/format'
import { buildScoresFeed, dayRefetchMs, dayStaleMs, follows, topGame } from '@/lib/scoresFeed'
import { useSettings } from '@/lib/settings'
import { gameSky } from '@/lib/sky'
import { colors, sizes } from '@/theme'

/** Games shown before "See more", besides those of followed teams. */
const FIRST_GAMES = 4

function LeagueGames({ title, games, followed }: { title: string; games: Game[]; followed: number }) {
  const [expanded, setExpanded] = useState(false)
  const first = Math.max(FIRST_GAMES, followed)
  const more = games.length > first
  return (
    <Section
      title={title}
      note={
        more ? (
          <TextButton onPress={() => setExpanded(!expanded)} expanded={expanded} label={`${expanded ? 'See less' : 'See more'} ${title} games`}>
            {expanded ? 'See less' : 'See more'}
          </TextButton>
        ) : undefined
      }
    >
      {(expanded ? games : games.slice(0, first)).map((g) => (
        <GameRow key={g.id} game={g} dated />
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

/** The top game, then a list for each sport with followed teams' games first. */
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
  const { following, groups, unscheduled } = buildScoresFeed(
    [...near, ...ahead].flatMap((r) => r.data?.games ?? []),
    schedules.flatMap((r) => r.data?.games ?? []),
    favs, leagues, today,
  )
  useScoreTaps(following)

  const all = [...following, ...groups.flatMap((g) => g.games)]
  // Until the week ahead loads, a finished game would hold the top spot for a moment.
  const settled = nearSettled && schedules.every((r) => !r.isPending) && (all.some((g) => g.state !== 'post') || ahead.every((r) => !r.isPending))
  const top = settled ? topGame(all, favs, today) : undefined
  const lists = feedLeagues
    .map((league) => {
      const games = [...following.filter((g) => g.league === league), ...(groups.find((g) => g.league === league)?.games ?? [])]
      const rest = [...new Map(games.map((g) => [g.id, g])).values()].filter((g) => g.league !== top?.league || g.id !== top.id)
      const isFollowed = (g: Game) => follows(g, g.away, favs) || follows(g, g.home, favs)
      const mine = rest.filter(isFollowed)
      return { league, games: [...mine, ...rest.filter((g) => !isFollowed(g))], followed: mine.length }
    })
    .filter((l) => l.games.length)
    // The sport whose games come soonest leads, as in the feed.
    .sort((a, b) => order(groups, a.league) - order(groups, b.league))

  const failed = queries.filter((r) => r.isError)
  const retry = () => failed.forEach((r) => r.refetch())

  return (
    <Page sky={top ? gameSky(top, favs) : QUIET_SKY} refreshControl={refresh}>
      <Stack.Screen options={{ headerShown: false }} />
      {top ? (
        <GameLink game={top}>
          <Duel game={top} />
        </GameLink>
      ) : null}
      <View style={{ height: top ? 26 : 0 }} />
      {settled ? (
        <Sections>
          {lists.map((l) => (
            <LeagueGames key={l.league} title={LEAGUE_TITLES[l.league]} games={l.games} followed={l.followed} />
          ))}
        </Sections>
      ) : (
        <Loading />
      )}
      {settled && !top ? failed.length ? <ErrorState error={failed[0].error} retry={retry} /> : <Empty>No games this week.</Empty> : null}
      <View style={{ marginTop: 24, gap: 12 }}>
        {unscheduled.length > 0 && !schedules.some((r) => r.isPending || r.isError) ? <Muted size={sizes.small}>No game scheduled yet: {unscheduled.map((f) => f.name).join(', ')}.</Muted> : null}
        {!favs.length && settled && top ? <Muted size={sizes.small}>Follow a team and its game takes the top spot.</Muted> : null}
        {failed.length > 0 && top ? (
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

function order(groups: { league: LeagueId }[], league: LeagueId) {
  const at = groups.findIndex((g) => g.league === league)
  return at < 0 ? groups.length : at
}
