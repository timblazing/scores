import { useQuery } from '@tanstack/react-query'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { barButton } from '@/components/DetailStack'
import { Duel, SmallDuel } from '@/components/Duel'
import { BoxScore } from '@/components/game/BoxScore'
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
import { Page, PagePlaceholder } from '@/components/Page'
import { Sections, TabBar, Tabs, usePullRefresh } from '@/components/ui'
import { getSummary, type Game, type LeagueId } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { isFootball, liveDrive } from '@/lib/football'
import { gameSky } from '@/lib/sky'

const TABS = [
  { value: 'game', label: 'Game' },
  { value: 'box', label: 'Box score' },
  { value: 'plays', label: 'Plays' },
  { value: 'stats', label: 'Stats' },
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
  const refresh = usePullRefresh(() => q.refetch())

  if (!q.data) return <PagePlaceholder query={q} refreshControl={refresh} />

  const { game, raw } = q.data
  const drive = liveDrive(raw, game)
  // Football's summary keeps the down with the drive.
  const shown = drive?.downDistance ? { ...game, situation: { ...game.situation, downDistance: drive.downDistance } } : game

  return (
    <>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button {...barButton} onPress={() => shareGame(game)}>
          Share
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      <Page sky={gameSky(game, favs)} bar title={<SmallDuel game={game} />} refreshControl={refresh}>
        <Duel game={shown} own />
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
            <TabBar>
              <Tabs value={tab} onChange={setTab} options={TABS} />
            </TabBar>
            {tab === 'game' ? (
              <>
                <WinChart raw={raw} game={game} />
                <View style={{ height: 20 }} />
                <Sections>
                  {isFootball(game) ? <Drives raw={raw} game={game} /> : null}
                  <Scoring raw={raw} game={game} />
                  <Leaders raw={raw} game={game} title="Leaders" />
                  <Odds raw={raw} game={game} />
                  <SeasonSeries raw={raw} game={game} />
                  <Injuries raw={raw} game={game} />
                  <LastFive raw={raw} game={game} />
                  <Standings raw={raw} game={game} />
                  <GameInfo raw={raw} game={game} />
                </Sections>
              </>
            ) : null}
            {tab === 'box' ? <BoxScore raw={raw} game={game} /> : null}
            {tab === 'plays' ? <Plays raw={raw} game={game} drive={drive} /> : null}
            {tab === 'stats' ? <TeamStats raw={raw} game={game} /> : null}
          </>
        )}
      </Page>
    </>
  )
}
