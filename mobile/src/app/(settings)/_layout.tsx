import { Stack } from 'expo-router'
import { overSky, stackOptions } from '@/components/DetailStack'

export const unstable_settings = { initialRouteName: 'settings/index' }

export default function SettingsLayout() {
  return (
    <Stack screenOptions={stackOptions}>
      <Stack.Screen name="settings/index" options={{ headerShown: false }} />
      <Stack.Screen name="settings/teams" options={overSky} />
    </Stack>
  )
}
