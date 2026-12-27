import { useQuery } from '@tanstack/react-query'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useRef, useState } from 'react'
import { View } from 'react-native'
import type Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { barButton } from '@/components/DetailStack'
import { Duel, SmallDuel } from '@/components/Duel'
import { BoxScore } from '@/components/game/BoxScore'
import { LatestPlays, ShotMap } from '@/components/game/Court'
import { Drive } from '@/components/game/Drive'
import { Drives, Scoring } from '@/components/game/Drives'
import { GameInfo } from '@/components/game/GameInfo'
import { Injuries, LastFive, SeasonSeries } from '@/components/game/History'
import { Leaders } from '@/components/game/Leaders'
import { Odds } from '@/components/game/Odds'
import { Plays } from '@/components/game/Plays'
import { Standings } from '@/components/game/Standings'
import { TeamStats } from '@/components/game/TeamStats'
import { WinChart } from '@/components/game/WinChart'
import { shareGame } from '@/components/GameRow'
import { BAR, Page, PagePlaceholder } from '@/components/Page'
import { Sections, TabBar, Tabs, usePullRefresh } from '@/components/ui'
import { getSummary, isHalftime, type Game, type LeagueId } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { driveView, isFootball, shortDown } from '@/lib/football'
import { gameSky } from '@/lib/sky'

type Any = any

const TABS = [
  { value: 'game', label: 'Game' },
  { value: 'box', label: 'Box Score' },
  { value: 'plays', label: 'Play-by-Play' },
  { value: 'stats', label: 'Team Stats' },
] as const
type Tab = (typeof TABS)[number]['value']

const MINUTE = 60_000

/** Every 15 seconds while it's live, and each minute around the start. */
function refetchMs(game: Game | undefined) {
  if (game?.state === 'in') return 15_000
  return game?.state === 'pre' && new Date(game.date).getTime() - Date.now() < 10 * MINUTE ? MINUTE : false
}

export default function GameScreen() {
  const { league, id } = useLocalSearchParams<{ league: LeagueId; id: string }>()
  const { favs } = useFavorites()
  const q = useQuery({ queryKey: ['summary', league, id], queryFn: () => getSummary(league, id), refetchInterval: (query) => refetchMs(query.state.data?.game) })
  const [tab, setTab] = useState<Tab>('game')
  const insets = useSafeAreaInsets()
  const scroller = useRef<Animated.ScrollView>(null)
  const tabsAt = useRef(0)
  /** From a button further down the page: the plays start at their top. */
  const openPlays = () => {
    setTab('plays')
    scroller.current?.scrollTo({ y: tabsAt.current - insets.top - BAR, animated: false })
  }
  const refresh = usePullRefresh(() => q.refetch())

  if (!q.data) return <PagePlaceholder query={q} refreshControl={refresh} />

  const { game, raw } = q.data
  return (
    <>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button {...barButton} onPress={() => shareGame(game)}>
          Share
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      <Page sky={gameSky(game, favs)} bar title={<SmallDuel game={game} down={shortDown(driveView(raw, game))} />} refreshControl={refresh} scroller={scroller}>
        <Duel game={game} own />
        {game.state === 'pre' ? (
          <View style={{ marginTop: 32 }}>
            <Sections>
              <Odds raw={raw} game={game} />
              <Leaders raw={raw} game={game} title="Season leaders" />
              <Injuries raw={raw} game={game} />
              <LastFive raw={raw} game={game} />
              <SeasonSeries raw={raw} game={game} />
              <Standings raw={raw} game={game} />
              <GameInfo raw={raw} game={game} />
            </Sections>
          </View>
        ) : (
          <>
            <View onLayout={(e) => (tabsAt.current = e.nativeEvent.layout.y)}>
              <TabBar>
                <Tabs value={tab} onChange={setTab} options={TABS} long />
              </TabBar>
            </View>
            {tab === 'game' ? <Gamecast raw={raw} game={game} onPlays={openPlays} /> : null}
            {tab === 'box' ? <BoxScore raw={raw} game={game} /> : null}
            {tab === 'plays' ? <Plays raw={raw} game={game} /> : null}
            {tab === 'stats' ? <TeamStats raw={raw} game={game} /> : null}
          </>
        )}
      </Page>
    </>
  )
}

/** Live: what's happening now, then the rest. Otherwise the win chance leads. */
function Gamecast({ raw, game, onPlays }: { raw: Any; game: Game; onPlays: () => void }) {
  const drive = driveView(raw, game)
  const football = isFootball(game)
  const court = !football && game.state === 'in' && !isHalftime(game)
  return (
    <Sections>
      {drive ? <Drive game={game} drive={drive} /> : null}
      {court ? <ShotMap raw={raw} game={game} /> : null}
      {court ? <LatestPlays raw={raw} game={game} onAll={onPlays} /> : null}
      <WinChart raw={raw} game={game} />
      <Scoring raw={raw} game={game} />
      {football ? <Drives raw={raw} game={game} /> : null}
      {football || court ? null : <ShotMap raw={raw} game={game} title="Shots" />}
      <Leaders raw={raw} game={game} title="Leaders" />
      <Odds raw={raw} game={game} />
      <SeasonSeries raw={raw} game={game} />
      <Injuries raw={raw} game={game} />
      <LastFive raw={raw} game={game} />
      <Standings raw={raw} game={game} />
      <GameInfo raw={raw} game={game} />
    </Sections>
  )
}
