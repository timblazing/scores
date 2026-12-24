import { Stack } from 'expo-router'
import { colors, fonts, sizes } from '@/theme'

/** Pages with a back button draw their sky under it, so the header has nothing of its own. */
export const overSky = {
  title: '',
  headerTransparent: true,
  headerStyle: { backgroundColor: 'transparent' },
  headerBackButtonDisplayMode: 'minimal',
  scrollEdgeEffects: { top: 'hidden' },
} as const

/** The one action in a page's bar: plain words on the sky. */
export const barButton = { hidesSharedBackground: true, tintColor: colors.ink, style: { fontFamily: fonts.strong, fontSize: sizes.tab } } as const

export const stackOptions = { contentStyle: { backgroundColor: colors.ground }, headerTintColor: colors.ink } as const

/** Stack used by the Scores and Search tabs. Detail routes (game, team, player) are shared across tabs. */
export function DetailStack() {
  return (
    <Stack screenOptions={stackOptions}>
      <Stack.Screen name="game/[league]/[id]" options={overSky} />
      <Stack.Screen name="team/[league]/[id]" options={overSky} />
      <Stack.Screen name="player/[league]/[id]" options={overSky} />
    </Stack>
  )
}
