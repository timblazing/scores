import type { ReactNode, Ref } from 'react'
import { TextInput, View, type TextInputInstance } from 'react-native'
import { colors, fonts, sizes } from '@/theme'

/** What you're looking for, as big as a page's title. */
export function SearchField({ ref, value, onChange, label, children }: { ref?: Ref<TextInputInstance>; value: string; onChange: (text: string) => void; label: string; children?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChange}
        accessibilityLabel={label}
        placeholder="SEARCH"
        placeholderTextColor={colors.below}
        selectionColor={colors.ink}
        keyboardAppearance="dark"
        returnKeyType="search"
        // Capitals from the keyboard: iOS text inputs can lose their place when a style changes the case.
        autoCapitalize="characters"
        autoCorrect={false}
        style={{ flex: 1, height: 56, padding: 0, color: colors.ink, fontFamily: fonts.display, fontSize: sizes.title }}
      />
      {children}
    </View>
  )
}
