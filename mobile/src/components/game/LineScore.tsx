import { View } from 'react-native'
import type { Game, Side } from '@/lib/espn'
import { sizes } from '@/theme'
import { Display, Muted, Text } from '../ui'
import { periodLabel } from './teams'

const cell = { width: 34, textAlign: 'right' } as const
const total = { width: 48, textAlign: 'right' } as const

/** Points by period. */
export function LineScore({ game }: { game: Game }) {
  if (!game.home.linescores.length) return null
  const periods = Array.from({ length: Math.max(4, game.home.linescores.length, game.away.linescores.length) }, (_, i) => i + 1)
  const row = (side: Side) => (
    <View key={side.id} style={{ flexDirection: 'row', alignItems: 'center', height: 32 }}>
      <Text strong numberOfLines={1} style={{ flex: 1 }}>
        {side.name}
      </Text>
      {periods.map((p) => (
        <Text key={p} tnum style={cell}>
          {side.linescores[p - 1] ?? '–'}
        </Text>
      ))}
      <Display size={sizes.points} style={total}>
        {side.score}
      </Display>
    </View>
  )
  return (
    <View style={{ paddingVertical: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 24 }}>
        <View style={{ flex: 1 }} />
        {periods.map((p) => (
          <Muted key={p} size={sizes.small} style={cell}>
            {p <= 4 ? p : periodLabel(p)}
          </Muted>
        ))}
        <Muted size={sizes.small} style={total}>
          T
        </Muted>
      </View>
      {row(game.away)}
      {row(game.home)}
    </View>
  )
}
