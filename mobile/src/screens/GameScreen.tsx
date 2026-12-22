import { useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { useLocalSearchParams } from 'expo-router'
import { useMemo, useState } from 'react'
import { Animated, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { HeroPlaceholder, heroScroll, useHeaderInset } from '@/components/Hero'
import { BoxScore } from '@/components/game/BoxScore'
import { CurrentDrive } from '@/components/game/Gamecast'
import { CompactHeader, GameHeader } from '@/components/game/GameHeader'
import { GameInfo } from '@/components/game/GameInfo'
import { Injuries } from '@/components/game/Injuries'
import { Leaders } from '@/components/game/Leaders'
import { LineScore } from '@/components/game/LineScore'
import { OddsCard } from '@/components/game/OddsCard'
import { LastFive, SeasonSeries } from '@/components/game/PastGames'
import { chartPlays, PlayByPlayCard, Plays } from '@/components/game/Plays'
import { Predictor } from '@/components/game/Predictor'
import { periodLabel, Section } from '@/components/game/sections'
import { Standings } from '@/components/game/Standings'
import { TeamStatsBars, TeamStatsTable } from '@/components/game/TeamStats'
import { WinChart } from '@/components/game/WinChart'
import { Card, Muted, Tabs, Text, usePullRefresh } from '@/components/ui'
import { getSummary, type LeagueId, type Situation } from '@/lib/espn'
import { isFootball, liveDrive } from '@/lib/football'
import { colors } from '@/theme'

type Tab = 'game' | 'box' | 'plays' | 'stats'

export default function GameScreen() {
  const { league, id } = useLocalSearchParams<{ league: LeagueId; id: string }>()
  const insets = useSafeAreaInsets()
  const q = useQuery({
    queryKey: ['summary', league, id],
    queryFn: () => getSummary(league, id),
    refetchInterval: (query) => (query.state.data?.game.state === 'in' ? 15_000 : false),
  })
  const [tab, setTab] = useState<Tab>('game')
  const refresh = usePullRefresh(() => q.refetch())
  const headerInset = useHeaderInset()

  // The compact header fades in as the bottom of the full header passes under the nav bar.
  const [scrollY] = useState(() => new Animated.Value(0))
  const [headerH, setHeaderH] = useState(0)
  const [compact, setCompact] = useState(false)
  const fadeStart = Math.max(1, headerH - headerInset - 40)
  const opacity = scrollY.interpolate({ inputRange: [fadeStart, fadeStart + 30], outputRange: [0, 1], extrapolate: 'clamp' })
  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: true,
        listener: (e: { nativeEvent: { contentOffset: { y: number } } }) => {
          const on = e.nativeEvent.contentOffset.y > fadeStart + 15
          setCompact((c) => (c === on ? c : on))
        },
      }),
    [scrollY, fadeStart],
  )

  const data = q.data
  const drive = useMemo(() => data && liveDrive(data.raw, data.game), [data])

  if (!q.isSuccess) return <HeroPlaceholder query={q} refreshControl={refresh} />

  const { game, raw } = q.data
  const started = game.state !== 'pre'
  const football = isFootball(game)
  const tabs: { value: Tab; label: string }[] = started
    ? [
        { value: 'game', label: 'Gamecast' },
        { value: 'box', label: 'Box Score' },
        { value: 'plays', label: 'Play-by-Play' },
        { value: 'stats', label: 'Team Stats' },
      ]
    : [{ value: 'game', label: 'Gamecast' }]
  const plays = chartPlays(raw)
  const active = started ? tab : 'game'
  const openTab = (t: Tab) => {
    Haptics.selectionAsync()
    setTab(t)
  }
  const hasWinProbability = raw.winprobability?.length > 1

  return (
    <View style={{ flex: 1 }}>
      <Animated.ScrollView {...heroScroll} refreshControl={refresh} onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: insets.bottom + 90 }}>
        <View onLayout={(e) => setHeaderH(e.nativeEvent.layout.height)}>
          <GameHeader game={game} drive={drive} />
        </View>
        <View style={{ borderBottomWidth: 0.5, borderBottomColor: colors.lineStrong }}>
          <Tabs options={tabs} value={active} onChange={setTab} />
        </View>
        <View style={{ padding: 12, gap: 12 }}>
          {active === 'game' && (
            <>
              {drive ? <CurrentDrive raw={raw} game={game} drive={drive} /> : null}
              {!football && game.state === 'in' && game.situation?.lastPlay ? <LastPlay situation={game.situation} /> : null}
              <LineScore game={game} />
              {started && football ? <PlayByPlayCard raw={raw} game={game} onMore={() => openTab('plays')} /> : null}
              {!started && <Predictor raw={raw} game={game} />}
              <Leaders raw={raw} game={game} title={started ? 'Game leaders' : 'Season leaders'} />
              {started && <TeamStatsBars raw={raw} game={game} onMore={() => openTab('stats')} />}
              {started && (hasWinProbability || plays.length > 1) ? (
                <Section title={hasWinProbability ? 'Win probability' : 'Game flow'} sub={hasWinProbability ? 'According to ESPN Analytics' : undefined}>
                  <View style={{ paddingTop: 12 }}>
                    <WinChart winprob={raw.winprobability ?? []} plays={plays} home={game.home} away={game.away} periodLabel={(p) => periodLabel(league, p)} />
                  </View>
                </Section>
              ) : null}
              <OddsCard game={game} />
              <Standings raw={raw} game={game} />
              <Injuries raw={raw} game={game} />
              <LastFive raw={raw} game={game} />
              <SeasonSeries raw={raw} game={game} />
              <GameInfo raw={raw} game={game} />
            </>
          )}
          {active === 'box' && <BoxScore raw={raw} game={game} />}
          {active === 'plays' && <Plays raw={raw} game={game} />}
          {active === 'stats' && <TeamStatsTable raw={raw} game={game} />}
        </View>
      </Animated.ScrollView>
      <CompactHeader game={game} drive={drive} opacity={opacity} active={compact} />
    </View>
  )
}

function LastPlay({ situation }: { situation: Situation }) {
  return (
    <Card>
      <View style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 4 }}>
        {situation.downDistance ? <Text style={{ fontSize: 13, fontWeight: '600' }}>{situation.downDistance}</Text> : null}
        <Muted style={{ fontSize: 13 }}>{situation.lastPlay}</Muted>
      </View>
    </Card>
  )
}
