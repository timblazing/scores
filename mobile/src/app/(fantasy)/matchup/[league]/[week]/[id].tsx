import { Stack, useLocalSearchParams } from 'expo-router'
import MatchupScreen from '@/screens/MatchupScreen'

export default function MatchupRoute() {
  const { league, week, id } = useLocalSearchParams<{ league: string; week: string; id: string }>()
  return (
    <>
      <Stack.Screen options={{ title: `Week ${week}` }} />
      <MatchupScreen id={league} week={Number(week)} matchup={id} />
    </>
  )
}
