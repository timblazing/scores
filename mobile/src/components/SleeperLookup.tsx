import { useState } from 'react'
import { Keyboard, TextInput, View } from 'react-native'
import { setSleeper, type SleeperUser } from '@/lib/settings'
import { getSleeperUser } from '@/lib/sleeper'
import { colors, fonts, sizes } from '@/theme'
import { Button, Text } from './ui'

/** Username field that checks the name against Sleeper and saves the user to settings when it exists. */
export function SleeperLookup({ initial = '', cta, onDone }: { initial?: string; cta: string; onDone?: (u: SleeperUser) => void }) {
  const [text, setText] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const name = text.trim().replace(/^@/, '')

  const submit = async () => {
    if (!name || busy) return
    setBusy(true)
    setError(undefined)
    try {
      const u = await getSleeperUser(name)
      if (!u) setError('Not found')
      else {
        Keyboard.dismiss()
        setSleeper(u)
        onDone?.(u)
      }
    } catch {
      setError('Couldn’t reach Sleeper')
    } finally {
      setBusy(false)
    }
  }

  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, borderBottomWidth: 1, borderBottomColor: colors.line }}>
        <TextInput
          value={text}
          onChangeText={(t) => {
            setText(t)
            setError(undefined)
          }}
          onSubmitEditing={submit}
          placeholder="Sleeper username"
          placeholderTextColor={colors.mute}
          selectionColor={colors.ink}
          keyboardAppearance="dark"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="go"
          style={{ flex: 1, height: 48, padding: 0, color: colors.ink, fontFamily: fonts.strong, fontSize: sizes.tab }}
        />
        <Button primary disabled={!name || busy} onPress={submit}>
          {busy ? 'Looking' : cta}
        </Button>
      </View>
      {error ? (
        <Text size={sizes.small} color={colors.bad} style={{ marginTop: 8 }}>
          {error}
        </Text>
      ) : null}
    </View>
  )
}
