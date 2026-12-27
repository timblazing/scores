import { View } from 'react-native'

/** An outline as big as the SF Symbol. */
export function SymbolView({ size = 24, tintColor }) {
  return <View style={{ width: size, height: size, borderRadius: 4, borderWidth: 1, borderColor: tintColor }} />
}
