// The SwiftUI league menu: its label shows, but it doesn't open.
import { Text as RNText, View } from 'react-native'
import { SymbolView } from './symbols'

export const Host = ({ children }) => <View>{children}</View>
export const Menu = ({ label }) => label
export const Picker = () => null
export const HStack = ({ children, spacing }) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing }}>{children}</View>
export const Text = ({ children, modifiers = [] }) => <RNText style={[{ color: '#fff' }, ...modifiers]}>{children}</RNText>
export const Image = ({ size, color }) => <SymbolView size={size} tintColor={color} />

export const font = ({ size }) => ({ fontFamily: 'SofiaSansExtraCondensed_900Black', fontSize: size })
export const padding = () => undefined
export const tag = () => undefined
