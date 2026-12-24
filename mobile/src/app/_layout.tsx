import { InstrumentSans_500Medium, InstrumentSans_600SemiBold } from '@expo-google-fonts/instrument-sans'
import { SofiaSansExtraCondensed_900Black, useFonts } from '@expo-google-fonts/sofia-sans-extra-condensed'
import { QueryClientProvider } from '@tanstack/react-query'
import { DarkTheme, ThemeProvider } from 'expo-router'
import { NativeTabs } from 'expo-router/native-tabs'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { queryClient, subscribeAppFocus } from '@/lib/query'
import Onboarding from '@/screens/Onboarding'
import { useSettings } from '@/lib/settings'
import { colors, fonts } from '@/theme'

SplashScreen.preventAutoHideAsync()

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.ground, card: colors.ground, border: colors.line, primary: colors.ink, text: colors.ink },
}

/** A tab that isn't open: lighter than muted text, since the bar's glass is over whatever scrolls by. */
const IDLE = '#d4d4d8'

const tabLabel = { fontFamily: fonts.strong, fontSize: 11 }

export default function RootLayout() {
  const { onboarded } = useSettings()
  const [loaded, error] = useFonts({ SofiaSansExtraCondensed_900Black, InstrumentSans_500Medium, InstrumentSans_600SemiBold })
  useEffect(subscribeAppFocus, [])
  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync()
  }, [loaded, error])
  if (!loaded && !error) return null

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={theme}>
        <StatusBar style="light" />
        {onboarded ? (
          // Screens set their own inset behavior; detail pages draw under the header with "never".
          // iOS draws the bar itself, a floating glass pill; the icons, labels and colours are ours.
          <NativeTabs
            tintColor={colors.ink}
            iconColor={{ default: IDLE, selected: colors.ink }}
            labelStyle={{ default: { ...tabLabel, color: IDLE }, selected: { ...tabLabel, color: colors.ink } }}
            minimizeBehavior="never"
          >
            <NativeTabs.Trigger name="(scores)" disableAutomaticContentInsets>
              <NativeTabs.Trigger.Label>Scores</NativeTabs.Trigger.Label>
              <NativeTabs.Trigger.Icon sf="sportscourt" />
            </NativeTabs.Trigger>
            <NativeTabs.Trigger name="(fantasy)" disableAutomaticContentInsets>
              <NativeTabs.Trigger.Label>Fantasy</NativeTabs.Trigger.Label>
              <NativeTabs.Trigger.Icon sf="football" />
            </NativeTabs.Trigger>
            <NativeTabs.Trigger name="(picks)" disableAutomaticContentInsets>
              <NativeTabs.Trigger.Label>Picks</NativeTabs.Trigger.Label>
              <NativeTabs.Trigger.Icon sf="checkmark" />
            </NativeTabs.Trigger>
            {/* A regular Search tab keeps all five destinations on one glass surface. */}
            <NativeTabs.Trigger name="(search)" disableAutomaticContentInsets>
              <NativeTabs.Trigger.Label>Search</NativeTabs.Trigger.Label>
              <NativeTabs.Trigger.Icon sf="magnifyingglass" />
            </NativeTabs.Trigger>
            <NativeTabs.Trigger name="(settings)" disableAutomaticContentInsets>
              <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
              <NativeTabs.Trigger.Icon sf="slider.horizontal.3" />
            </NativeTabs.Trigger>
          </NativeTabs>
        ) : (
          <Onboarding />
        )}
      </ThemeProvider>
    </QueryClientProvider>
  )
}
