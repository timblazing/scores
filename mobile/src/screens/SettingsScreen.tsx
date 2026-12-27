import Constants from 'expo-constants'
import { router } from 'expo-router'
import { useState } from 'react'
import { Switch, View } from 'react-native'
import { Page } from '@/components/Page'
import { SleeperLookup } from '@/components/SleeperLookup'
import { Button, Empty, Fact, Loading, Muted, Rows, Section, Sections, TeamRow, Text, TextButton } from '@/components/ui'
import { LEAGUE_IDS, LEAGUE_TITLES } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { setOnboarded, setSleeper, toggleFantasyLeague, toggleLeague, useSettings } from '@/lib/settings'
import { useFollowingSky } from '@/lib/skies'
import { useMyFantasyLeagues } from '@/lib/useFantasy'
import { colors, sizes } from '@/theme'

function SwitchRow({ label, value, disabled, onChange }: { label: string; value: boolean; disabled?: boolean; onChange: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, height: 54 }}>
      <Text strong numberOfLines={1} style={{ flex: 1 }}>
        {label}
      </Text>
      <Switch accessibilityLabel={label} value={value} disabled={disabled} onValueChange={onChange} />
    </View>
  )
}

export default function SettingsScreen() {
  const { leagues, sleeper, hiddenFantasy } = useSettings()
  const { favs } = useFavorites()
  const mine = useMyFantasyLeagues()
  const [editing, setEditing] = useState(false)

  return (
    <Page sky={useFollowingSky()} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      <Sections>
        <Section title="Following">
          <Rows>
            {favs.map((f) => (
              <TeamRow key={f.league + f.id} {...f} unfollow />
            ))}
          </Rows>
          {favs.length ? null : <Empty>Their games take the top spot.</Empty>}
          <View style={{ marginTop: favs.length ? 16 : 0 }}>
            <Button onPress={() => router.push('/settings/teams')}>Add teams</Button>
          </View>
        </Section>

        <Section title="On Scores">
          <Rows>
            {LEAGUE_IDS.map((l) => (
              <SwitchRow key={l} label={LEAGUE_TITLES[l]} value={leagues.includes(l)} disabled={leagues.length === 1 && leagues.includes(l)} onChange={() => toggleLeague(l)} />
            ))}
          </Rows>
        </Section>

        <Section title="Fantasy">
          {sleeper && !editing ? (
            <>
              <Rows>
                <Fact label="Sleeper account">{sleeper.displayName ?? sleeper.username}</Fact>
                {mine.all?.map((l) => (
                  <SwitchRow key={l.id} label={l.name} value={!hiddenFantasy.includes(l.id)} onChange={() => toggleFantasyLeague(l.id)} />
                ))}
              </Rows>
              {mine.isPending ? <Loading /> : null}
              {mine.isError ? <Empty>Couldn’t load your leagues.</Empty> : null}
              {mine.all?.length === 0 ? <Empty>No Sleeper leagues this season.</Empty> : null}
              <View style={{ flexDirection: 'row', gap: 24, paddingTop: 16 }}>
                <TextButton onPress={() => setEditing(true)}>Change account</TextButton>
                <TextButton color={colors.bad} onPress={() => setSleeper(undefined)}>
                  Remove
                </TextButton>
              </View>
            </>
          ) : (
            <>
              <SleeperLookup initial={sleeper?.username} cta="Save" onDone={() => setEditing(false)} />
              <View style={{ paddingTop: 12 }}>
                {sleeper ? <TextButton onPress={() => setEditing(false)}>Cancel</TextButton> : <Muted size={sizes.small}>Your Sleeper leagues show up in Fantasy.</Muted>}
              </View>
            </>
          )}
        </Section>

        <Section title="About">
          <Rows>
            <Fact label="Version">
              {Constants.expoConfig?.version} ({Constants.expoConfig?.ios?.buildNumber})
            </Fact>
            <Fact label="Data">ESPN and Sleeper</Fact>
          </Rows>
          <View style={{ paddingTop: 16 }}>
            <TextButton onPress={() => setOnboarded(false)}>Show first run again</TextButton>
          </View>
        </Section>
      </Sections>
    </Page>
  )
}
