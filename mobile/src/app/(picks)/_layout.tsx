import { Stack } from 'expo-router'
import { stackOptions } from '@/components/DetailStack'

export default function PicksLayout() {
  return <Stack screenOptions={{ ...stackOptions, headerShown: false }} />
}
