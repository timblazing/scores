import { Stack } from 'expo-router'
import { overSky, stackOptions } from '@/components/DetailStack'

export default function FantasyLayout() {
  return (
    <Stack screenOptions={stackOptions}>
      <Stack.Screen name="fantasy" options={{ headerShown: false }} />
      <Stack.Screen name="matchup/[league]/[week]/[id]" options={overSky} />
      <Stack.Screen name="fplayer/[id]" options={overSky} />
    </Stack>
  )
}
