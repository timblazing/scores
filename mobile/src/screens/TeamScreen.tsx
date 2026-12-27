import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { BarChart } from '@/components/BarChart'
import { barButton } from '@/components/DetailStack'
import { Page, PagePlaceholder } from '@/components/Page'
import { BarTitle, PageTop } from '@/components/PageTop'
import { Story } from '@/components/Story'
import { Display, Empty, ErrorState, FitName, injuryTone, Loading, Logo, Muted, PlayerRow, Rows, Rule, Section, Sections, TabBar, Tabs, Text, TextButton, toggleFollow, usePullRefresh } from '@/components/ui'
import { getNews, getRoster, getTeamSchedule, hasLost, headshot, teamLogo, type Game, type LeagueId } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { time, shortDate, ymd } from '@/lib/format'
import { teamsSky } from '@/lib/teamSky'
import { colors, ruled, sizes } from '@/theme'

type Any = any

/** Each tab's `value` is also the first part of its query key. */
const TABS = [
  { value: 'schedule', label: 'Schedule' },
  { value: 'roster', label: 'Roster' },
  { value: 'news', label: 'News' },
] as const
type Tab = (typeof TABS)[number]['value']

const useSeason = (league: LeagueId, id: string, type: '2' | '3') =>
  useQuery({ queryKey: ['schedule', league, id, type], queryFn: () => getTeamSchedule(league, id, type), staleTime: 60_000 })

export default function TeamScreen() {
  const { league, id } = useLocalSearchParams<{ league: LeagueId; id: string }>()
  const regular = useSeason(league, id, '2')
  const post = useSeason(league, id, '3')
  const [tab, setTab] = useState<Tab>('schedule')
  const { isFav } = useFavorites()
  const queryClient = useQueryClient()
  const refresh = usePullRefresh(() => Promise.all(TABS.map((t) => queryClient.refetchQueries({ queryKey: [t.value, league, id], type: 'active' }))))

  if (!regular.data) return <PagePlaceholder query={regular} refreshControl={refresh} />

  const t = regular.data.team
  const name = league === 'cfb' ? t.location : t.name
  const following = isFav(league, id)
  const games = [...regular.data.games, ...(post.data?.games ?? [])]

  return (
    <>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button {...barButton} accessibilityLabel={following ? 'Unfollow team' : 'Follow team'} onPress={() => toggleFollow({ league, id, abbr: t.abbr, name: t.displayName }, following)}>
          {following ? 'Following' : 'Follow'}
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      <Page sky={teamsSky([t.color])} bar title={<BarTitle>{name}</BarTitle>} refreshControl={refresh}>
        <PageTop picture={<Logo src={teamLogo(league, t.abbr, 208, id)} size={92} />} name={name} meta={[t.record, t.standing].filter(Boolean).join(', ')} stats={teamStats(games, id)} />
        <TabBar>
          <Tabs value={tab} onChange={setTab} options={TABS} />
        </TabBar>
        {tab === 'schedule' ? (
          <>
            <Margins games={games} teamId={id} />
            <View style={{ height: 14 }} />
            <Rule />
            <Schedule games={games} teamId={id} />
            {post.isError ? <ErrorState error={post.error} retry={post.refetch} /> : null}
          </>
        ) : null}
        {tab === 'roster' ? <Roster league={league} id={id} /> : null}
        {tab === 'news' ? <TeamNews league={league} id={id} /> : null}
      </Page>
    </>
  )
}

/** A game from this team's side. */
function ours(g: Game, teamId: string) {
  const home = g.home.id === teamId
  const [us, opp] = home ? [g.home, g.away] : [g.away, g.home]
  return { home, us, opp, won: us.winner ?? hasLost(g, opp) }
}

/** Games with a result. Postponed ones have no score. */
const finished = (games: Game[], teamId: string) =>
  games
    .filter((g) => g.state === 'post' && g.home.score != null && g.away.score != null)
    .map((g) => {
      const { home, us, opp, won } = ours(g, teamId)
      return { g, home, opp, won, tied: Number(us.score) === Number(opp.score), scored: Number(us.score), allowed: Number(opp.score) }
    })

function teamStats(games: Game[], teamId: string) {
  const done = finished(games, teamId)
  if (!done.length) return []
  const scored = done.reduce((n, d) => n + d.scored, 0)
  const allowed = done.reduce((n, d) => n + d.allowed, 0)
  const results = done.map((d) => (d.tied ? 'T' : d.won ? 'W' : 'L')).reverse()
  const broken = results.findIndex((r) => r !== results[0])
  return [
    { label: 'Points a game', value: (scored / done.length).toFixed(1) },
    { label: 'Allowed a game', value: (allowed / done.length).toFixed(1) },
    { label: 'Margin', value: `${scored > allowed ? '+' : ''}${scored - allowed}` },
    { label: 'Streak', value: `${results[0]}${broken < 0 ? results.length : broken}` },
  ]
}

/** As many bars as a phone has room to label. */
const MOST_BARS = 13

function Margins({ games, teamId }: { games: Game[]; teamId: string }) {
  const done = finished(games, teamId).slice(-MOST_BARS)
  if (done.length < 2) return null
  return (
    <BarChart
      signed
      height={150}
      bars={done.map(({ g, home, opp, scored, allowed, won, tied }) => ({
        id: g.id,
        value: scored - allowed,
        title: `${tied ? 'Tied' : won ? 'Won' : 'Lost'} ${scored}–${allowed} ${home ? 'vs' : 'at'} ${opp.name}`,
        href: `/game/${g.league}/${g.id}`,
      }))}
    />
  )
}

/** Upcoming and past games shown before "Full schedule". */
const SOON = 3
const RECENT = 13

/** The live game, the next few, then results from the latest back. */
function Schedule({ games, teamId }: { games: Game[]; teamId: string }) {
  const [full, setFull] = useState(false)
  if (!games.length) return <Empty>No games scheduled.</Empty>
  const live = games.filter((g) => g.state === 'in')
  const next = games.filter((g) => g.state === 'pre')
  const past = games.filter((g) => g.state === 'post').reverse()
  const long = next.length > SOON || past.length > RECENT
  const shown = full || !long ? [...live, ...next, ...past] : [...live, ...next.slice(0, SOON), ...past.slice(0, RECENT)]
  return (
    <>
      {shown.map((g, i) => (
        <ScheduleRow key={g.id} g={g} teamId={teamId} last={i === shown.length - 1} />
      ))}
      {long ? (
        <View style={{ paddingVertical: 14 }}>
          <TextButton expanded={full} onPress={() => setFull(!full)}>
            {full ? 'See less' : 'Full schedule'}
          </TextButton>
        </View>
      ) : null}
    </>
  )
}

function ScheduleRow({ g, teamId, last }: { g: Game; teamId: string; last: boolean }) {
  const { home, us, opp, won } = ours(g, teamId)
  const live = g.state === 'in'
  const scored = us.score != null && opp.score != null
  const tied = us.score === opp.score
  return (
    <Link href={`/game/${g.league}/${g.id}`} asChild>
      <Pressable>
        <View style={[{ flexDirection: 'row', alignItems: 'center', height: 44, gap: 12 }, !last && ruled]}>
          <Text strong={live} size={sizes.small} color={live ? colors.ink : colors.mute} style={{ width: 52 }}>
            {live ? 'Now' : shortDate(ymd(new Date(g.date)))}
          </Text>
          <Logo src={opp.logo} size={26} />
          <FitName league={g.league} name={opp.name} abbr={opp.abbr} prefix={home ? '' : 'at '} style={{ flex: 1 }} />
          {g.state === 'post' && scored ? <Display color={tied ? colors.ink : won ? colors.good : colors.bad}>{tied ? 'T' : won ? 'W' : 'L'}</Display> : null}
          <View style={{ minWidth: 62, alignItems: 'flex-end' }}>
            {g.state !== 'pre' && !scored ? (
              <Muted size={sizes.small}>{g.shortDetail}</Muted>
            ) : (
              <Display color={g.state === 'pre' ? colors.mute : colors.ink}>{g.state === 'pre' ? (g.timeTBD ? 'TBD' : time(g.date)) : `${us.score}–${opp.score}`}</Display>
            )}
          </View>
        </View>
      </Pressable>
    </Link>
  )
}

const GROUPS: Record<string, string> = { offense: 'Offense', defense: 'Defense', specialTeam: 'Special teams' }

function Roster({ league, id }: { league: LeagueId; id: string }) {
  const q = useQuery({ queryKey: ['roster', league, id], queryFn: () => getRoster(league, id), staleTime: 10 * 60_000 })
  if (q.isPending) return <Loading />
  if (q.isError) return <ErrorState error={q.error} retry={q.refetch} />
  const athletes: Any[] = q.data.athletes ?? []
  if (!athletes.length) return <Empty>No roster yet.</Empty>
  const groups: { name: string; items: Any[] }[] = athletes[0]?.items ? athletes.map((g) => ({ name: GROUPS[g.position] ?? g.position, items: g.items })) : [{ name: 'Players', items: athletes }]
  const coach = q.data.coach?.[0]
  return (
    <Sections>
      {groups
        .filter((g) => g.items.length)
        .map((g, i) => (
          <Section key={g.name} title={g.name} note={i === 0 && coach ? `Coach ${coach.firstName} ${coach.lastName}` : undefined}>
            <Rows>
              {g.items.map((a) => (
                <PlayerRow
                  key={a.id}
                  href={`/player/${league}/${a.id}`}
                  photo={headshot(league, a.id, 80)}
                  name={a.displayName}
                  meta={[a.jersey && `#${a.jersey}`, a.position?.displayName, a.displayHeight, a.displayWeight].filter(Boolean).join(', ')}
                  right={
                    a.injuries?.length ? (
                      <Text strong size={sizes.small} color={injuryTone(a.injuries[0].status)}>
                        {a.injuries[0].status}
                      </Text>
                    ) : undefined
                  }
                />
              ))}
            </Rows>
          </Section>
        ))}
    </Sections>
  )
}

function TeamNews({ league, id }: { league: LeagueId; id: string }) {
  const q = useQuery({ queryKey: ['news', league, id], queryFn: () => getNews(league, id, 15), staleTime: 2 * 60_000 })
  if (q.isPending) return <Loading />
  if (q.isError) return <ErrorState error={q.error} retry={q.refetch} />
  if (!q.data.length) return <Empty>No recent stories.</Empty>
  return (
    <>
      <Rule />
      <Rows>
        {q.data.map((a) => (
          <Story key={a.id} {...a} />
        ))}
      </Rows>
    </>
  )
}
