import { useQuery } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useState, type ReactNode } from 'react'
import { View } from 'react-native'
import { FantasyDuel } from '@/components/fantasy/FantasyDuel'
import { HeadToHead } from '@/components/fantasy/HeadToHead'
import { LeagueWeek } from '@/components/fantasy/LeagueWeek'
import { StandingsView } from '@/components/fantasy/Standings'
import { Page } from '@/components/Page'
import { QUIET_SKY } from '@/components/Sky'
import { Button, Display, Empty, ErrorState, HeaderMenu, Loading, Muted, Section, Stepper, TabBar, Tabs, usePullRefresh } from '@/components/ui'
import { getScoreboard } from '@/lib/espn'
import { matchupSky } from '@/lib/fantasyMatchup'
import { setFantasyLeague, setFantasyView, useFantasySelection } from '@/lib/fantasySelection'
import { useSettings } from '@/lib/settings'
import { playoffRound, shortLeagueName, type FantasyLeague, type NflState } from '@/lib/sleeper'
import { scoreMatchup, useFantasyLeague, useFantasyWeek, useMyFantasyLeagues, useNflState } from '@/lib/useFantasy'
import { sizes } from '@/theme'

const VIEWS = [
  { value: 'matchup', label: 'Matchup' },
  { value: 'league', label: 'League' },
  { value: 'standings', label: 'Standings' },
] as const

/** The last week on offer: the end of the league's three-week playoffs. */
const lastWeek = (league?: FantasyLeague) => (league ? Math.min(18, league.playoffWeekStart + 2) : 17)

function currentWeek(state: NflState | undefined, last: number) {
  if (!state || state.seasonType === 'pre') return 1
  return state.seasonType === 'regular' ? Math.min(state.week, last) : last
}

const Prompt = ({ title, children }: { title: string; children: string }) => (
  <Page sky={QUIET_SKY}>
    <Display accessibilityRole="header" size={sizes.title}>
      {title}
    </Display>
    <Empty>{children}</Empty>
    <Button onPress={() => router.push('/settings')}>Open Settings</Button>
  </Page>
)

export default function FantasyScreen() {
  const { league: stored } = useFantasySelection()
  const { sleeper } = useSettings()
  const mine = useMyFantasyLeagues()
  const leagues = mine.visible ?? []
  const league = leagues.find((l) => l.id === stored)?.id ?? leagues[0]?.id

  if (!sleeper) return <Prompt title="Fantasy">Add your Sleeper username in Settings to see your matchups and standings.</Prompt>
  if (!league) {
    if (mine.data) return <Prompt title="Fantasy">{mine.data.length ? 'All your leagues are hidden.' : 'No Sleeper leagues this season.'}</Prompt>
    return <Page sky={QUIET_SKY}>{mine.isPending ? <Loading /> : <ErrorState error={mine.error} retry={mine.refetch} from="Sleeper" />}</Page>
  }
  const menu = <HeaderMenu value={league} onChange={setFantasyLeague} options={leagues.map((l) => ({ value: l.id, label: l.name, short: shortLeagueName(l.name) }))} />
  return <LeaguePage key={league} id={league} menu={menu} />
}

function LeaguePage({ id, menu }: { id: string; menu: ReactNode }) {
  const { view } = useFantasySelection()
  const state = useNflState()
  const league = useFantasyLeague(id)
  const nflWeeks = useQuery({ queryKey: ['sb', 'nfl', 'current'], queryFn: () => getScoreboard('nfl'), staleTime: 5 * 60_000 })
  const [picked, setPicked] = useState<number | null>(null)
  const last = lastWeek(league.data)
  const week = picked ?? currentWeek(state.data, last)

  const data = useFantasyWeek(id, week)
  const { matchups, teams, pairs, myRoster } = data
  const refresh = usePullRefresh(() => Promise.all([matchups.refetch(), teams.refetch(), state.refetch()]))
  const error = league.error ?? matchups.error ?? teams.error

  const pair = pairs.find(([a]) => a.rosterId === myRoster)
  const players = data.proj.data?.players ?? new Map()
  const [scoreA, scoreB] = (pair ?? []).map((m) => m && league.data && scoreMatchup(m, league.data, data.proj.data?.stats, data.games, players))
  const round = league.data && playoffRound(league.data, week)
  const dates = nflWeeks.data?.weeks?.find((w) => w.seasonType === '2' && Number(w.week) === week)?.detail

  const stepper = <Stepper label={`Week ${week}`} onPrev={week > 1 ? () => setPicked(week - 1) : undefined} onNext={week < last ? () => setPicked(week + 1) : undefined} />
  const tabs = (
    <TabBar first={view !== 'matchup' || !scoreA}>
      <Tabs value={view} onChange={setFantasyView} options={VIEWS} />
    </TabBar>
  )

  return (
    <Page sky={matchupSky(scoreA, scoreB, players)} bar lead={menu} refreshControl={refresh}>
      {view === 'matchup' && pair && scoreA ? <FantasyDuel mine a={pair[0]} b={pair[1]} scoreA={scoreA} scoreB={scoreB} teams={teams.data} /> : null}
      {tabs}
      {error ? <ErrorState error={error} retry={() => (matchups.refetch(), league.refetch(), teams.refetch())} from="Sleeper" /> : null}
      {!error && (!league.data || (view !== 'standings' && (matchups.isPending || teams.isPending))) ? <Loading /> : null}
      {league.data && view === 'standings' ? <StandingsView league={league.data} /> : null}
      {league.data && matchups.data && teams.data && view === 'league' ? (
        <LeagueWeek league={league.data} week={week} round={round?.round} data={data}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, marginBottom: 14 }}>
            {stepper}
            <Muted>{pairs.length ? (round?.name ?? dates) : 'No matchups'}</Muted>
          </View>
        </LeagueWeek>
      ) : null}
      {league.data && matchups.data && teams.data && view === 'matchup' ? (
        pair ? (
          <HeadToHead mine league={league.data} pair={pair} data={data} week={stepper} />
        ) : (
          <Section title="Starters" note={stepper}>
            <Empty>You don’t have a matchup this week.</Empty>
          </Section>
        )
      ) : null}
    </Page>
  )
}
