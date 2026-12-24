import { View } from 'react-native'
import { colors } from '@/theme'

/** Two values growing out from the middle, the better one in white. `better` defaults to the larger. */
export function SplitBar({ away, home, better = away - home }: { away: number; home: number; better?: number }) {
  const total = away + home
  const half = (value: number, wins: boolean, left?: boolean) => (
    <View style={{ flex: 1, height: 6, backgroundColor: colors.line, alignItems: left ? 'flex-end' : 'flex-start' }}>
      <View style={{ height: 6, width: `${total ? (value / total) * 100 : 0}%`, backgroundColor: wins ? colors.ink : colors.below }} />
    </View>
  )
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {half(away, better > 0, true)}
      {half(home, better < 0)}
    </View>
  )
}
