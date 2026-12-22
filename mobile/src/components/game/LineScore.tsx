import { View } from 'react-native'
import type { Game, Side } from '@/lib/espn'
import { card, colors } from '@/theme'
import { Divider, Text } from '../ui'
import { periodLabel, TeamTag } from './sections'

export function LineScore({ game }: { game: Game }) {
  const n = Math.max(4, game.home.linescores.length, game.away.linescores.length)
  if (!game.home.linescores.length) return null
  const cols = Array.from({ length: n }, (_, i) => i + 1)
  const cell = { width: 30, textAlign: 'center' as const }
  const row = (s: Side) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}>
      <View style={{ flex: 1, minWidth: 64, paddingRight: 8 }}>
        <TeamTag side={s} full />
      </View>
      {cols.map((c) => (
        <Text key={c} tnum style={[cell, { color: colors.muted, fontSize: 14 }]}>
          {s.linescores[c - 1] ?? '-'}
        </Text>
      ))}
      <Text tnum style={[cell, { fontWeight: '700', width: 38, fontSize: 15 }]}>
        {s.score}
      </Text>
    </View>
  )
  return (
    <View style={card}>
      <View style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
        <View style={{ flexDirection: 'row', paddingBottom: 4 }}>
          <View style={{ flex: 1 }} />
          {cols.map((c) => (
            <Text key={c} style={[cell, { fontSize: 12, fontWeight: '600', color: colors.faint }]}>
              {c <= 4 ? c : periodLabel(game.league, c)}
            </Text>
          ))}
          <Text style={[cell, { fontSize: 12, fontWeight: '600', color: colors.faint, width: 38 }]}>T</Text>
        </View>
        <Divider />
        {row(game.away)}
        <Divider />
        {row(game.home)}
      </View>
    </View>
  )
}
