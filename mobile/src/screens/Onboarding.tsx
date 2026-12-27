import * as Haptics from 'expo-haptics'
import { SymbolView } from 'expo-symbols'
import { useState, type ReactNode } from 'react'
import { KeyboardAvoidingView, Pressable, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Page } from '@/components/Page'
import { SleeperLookup } from '@/components/SleeperLookup'
import { TeamPicker } from '@/components/TeamPicker'
import { Button, Display, Empty, Fact, LeagueIcon, Loading, Muted, Rows, Rule, Text } from '@/components/ui'
import { LEAGUE_IDS, LEAGUE_TITLES, type LeagueId } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { setLeagues, setOnboarded, useSettings } from '@/lib/settings'
import { useFollowingSky } from '@/lib/skies'
import { useMyFantasyLeagues } from '@/lib/useFantasy'
import { colors, fonts, GUTTER, sizes } from '@/theme'

function Step({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <>
      <Display accessibilityRole="header" size={sizes.title}>
        {title}
      </Display>
      <Muted style={{ marginTop: 6, marginBottom: 14 }}>{sub}</Muted>
      {children}
    </>
  )
}

function LeagueStep({ picked, onToggle }: { picked: LeagueId[]; onToggle: (l: LeagueId) => void }) {
  return (
    <Step title="Pick your leagues" sub="You can change this later in Settings.">
      <Rule />
      <Rows>
        {LEAGUE_IDS.map((l) => {
          const on = picked.includes(l)
          return (
            <Pressable
              key={l}
              onPress={() => {
                Haptics.selectionAsync()
                onToggle(l)
              }}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 16, height: 72, opacity: on ? 1 : 0.62 }}
            >
              <LeagueIcon league={l} size={28} color={colors.ink} />
              <Display size={sizes.figure} style={{ flex: 1 }}>
                {LEAGUE_TITLES[l]}
              </Display>
              {on ? <SymbolView name="checkmark" size={20} tintColor={colors.ink} /> : null}
            </Pressable>
          )
        })}
      </Rows>
    </Step>
  )
}

function TeamStep({ leagues }: { leagues: LeagueId[] }) {
  const [q, setQ] = useState('')
  return (
    <Step title="Pick your teams" sub="They get the top spot, and the sky.">
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder="Search teams"
        placeholderTextColor={colors.mute}
        selectionColor={colors.ink}
        keyboardAppearance="dark"
        autoCapitalize="none"
        autoCorrect={false}
        clearButtonMode="while-editing"
        style={{ height: 40, padding: 0, color: colors.ink, fontFamily: fonts.strong, fontSize: sizes.tab }}
      />
      <TeamPicker leagues={leagues} query={q} />
    </Step>
  )
}

function SleeperStep() {
  const { sleeper } = useSettings()
  const mine = useMyFantasyLeagues()
  return (
    <Step title="Fantasy football" sub="Add your Sleeper username to see your matchups and standings.">
      <Rule />
      <SleeperLookup initial={sleeper?.username} cta="Find" />
      {sleeper ? (
        <>
          <Rows>
            <Fact label="Sleeper account">{sleeper.displayName ?? sleeper.username}</Fact>
            {mine.all?.map((l) => (
              <Text key={l.id} strong numberOfLines={1} style={{ paddingVertical: 16 }}>
                {l.name}
              </Text>
            ))}
          </Rows>
          {mine.isPending ? <Loading /> : null}
          {mine.all?.length === 0 ? <Empty>No Sleeper leagues this season.</Empty> : null}
        </>
      ) : null}
    </Step>
  )
}

export default function Onboarding() {
  const insets = useSafeAreaInsets()
  const settings = useSettings()
  const { favs } = useFavorites()
  const sky = useFollowingSky()
  const [picked, setPicked] = useState<LeagueId[]>(settings.leagues)
  const [step, setStep] = useState(0)
  const steps = picked.includes('nfl') ? 3 : 2
  const next = () => {
    if (step === 0) setLeagues(picked)
    if (step === steps - 1) setOnboarded(true)
    else setStep(step + 1)
  }
  const label = step === 0 ? 'Continue' : step === 1 ? (favs.length ? `Continue with ${favs.length} ${favs.length === 1 ? 'team' : 'teams'}` : 'Skip') : settings.sleeper ? 'Get started' : 'Skip'

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.ground }}>
      {/* Each step starts at its top. */}
      <Page key={step} sky={sky} bottom={24} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {step === 0 ? <LeagueStep picked={picked} onToggle={(l) => setPicked(LEAGUE_IDS.filter((x) => (x === l ? !picked.includes(x) : picked.includes(x))))} /> : null}
        {step === 1 ? <TeamStep leagues={picked} /> : null}
        {step === 2 ? <SleeperStep /> : null}
      </Page>
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: GUTTER, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 16) }}>
        {step > 0 ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => setStep(step - 1)} style={{ width: 50, height: 50, borderRadius: 99, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.fill }}>
            <SymbolView name="chevron.left" size={18} weight="semibold" tintColor={colors.ink} />
          </Pressable>
        ) : null}
        <Button primary wide disabled={step === 0 && !picked.length} onPress={next}>
          {label}
        </Button>
      </View>
    </KeyboardAvoidingView>
  )
}
