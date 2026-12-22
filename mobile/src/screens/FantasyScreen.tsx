import { router, Stack } from 'expo-router'
import { Pressable, View } from 'react-native'
import { StandingsView } from '@/components/fantasy/Standings'
import { WeekView } from '@/components/fantasy/WeekView'
import { useHeaderInset } from '@/components/Hero'
import { Empty, ErrorState, HeaderMenu, Loading, Tabs, Text } from '@/components/ui'
import { setFantasyLeague, setFantasyView, useFantasySelection } from '@/lib/fantasySelection'
import { useSettings } from '@/lib/settings'
import { shortLeagueName } from '@/lib/sleeper'
import { useMyFantasyLeagues } from '@/lib/useFantasy'
import { colors } from '@/theme'

const VIEWS = [
  { value: 'matchup', label: 'Matchup' },
  { value: 'league', label: 'League' },
  { value: 'standings', label: 'Standings' },
] as const

function Prompt({ children, action }: { children: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View style={{ paddingHorizontal: 12, paddingTop: 8, gap: 12 }}>
      <Empty>{children}</Empty>
      {action && (
        <Pressable onPress={action.onPress} style={{ alignSelf: 'center', backgroundColor: colors.raised, paddingHorizontal: 20, paddingVertical: 11, borderRadius: 100 }}>
          <Text style={{ fontSize: 15, fontWeight: '600' }}>{action.label}</Text>
        </Pressable>
      )}
    </View>
  )
}

export default function FantasyScreen() {
  const { league: stored, view } = useFantasySelection()
  const { sleeper } = useSettings()
  const mine = useMyFantasyLeagues()
  const inset = useHeaderInset()
  const leagues = mine.visible ?? []
  const league = leagues.find((l) => l.id === stored)?.id ?? leagues[0]?.id

  if (!sleeper || !league) {
    return (
      <>
        <Stack.Screen options={{ title: '' }} />
        {!sleeper ? (
          <Prompt action={{ label: 'Open Settings', onPress: () => router.push('/settings') }}>Add your Sleeper username in Settings</Prompt>
        ) : mine.isPending ? (
          <Loading />
        ) : mine.isError ? (
          <View style={{ padding: 12 }}>
            <ErrorState error={mine.error} retry={mine.refetch} />
          </View>
        ) : (
          <Prompt action={{ label: 'Open Settings', onPress: () => router.push('/settings') }}>{mine.all?.length ? 'All your leagues are hidden' : 'No Sleeper leagues this season'}</Prompt>
        )}
      </>
    )
  }

  return (
    <>
      <Stack.Screen options={{ title: '' }} />
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.View>
          <HeaderMenu value={league} onChange={setFantasyLeague} options={leagues.map((l) => ({ value: l.id, label: l.name, short: shortLeagueName(l.name) }))} />
        </Stack.Toolbar.View>
      </Stack.Toolbar>
      <View style={{ flex: 1 }}>
        {view === 'standings' ? <StandingsView key={league} id={league} /> : <WeekView key={league} id={league} mine={view === 'matchup'} />}
        {/* The week strip, or the standings' own bar, paints the background behind the tabs. */}
        <View style={{ position: 'absolute', top: inset, left: 0, right: 0, zIndex: 11 }}>
          <Tabs fill value={view} onChange={setFantasyView} options={VIEWS} />
        </View>
      </View>
    </>
  )
}
