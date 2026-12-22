import { View } from 'react-native'
import type { Game } from '@/lib/espn'
import { readable } from '@/lib/format'
import { scoreFont } from '@/theme'
import { Logo, Text } from '../ui'
import { Section } from './sections'
import { SplitBar } from './TeamStats'

type Any = any

export function Predictor({ raw, game }: { raw: Any; game: Game }) {
  const p = raw.predictor
  if (!p?.homeTeam?.gameProjection) return null
  const home = Number(p.homeTeam.gameProjection)
  const away = Number(p.awayTeam?.gameProjection ?? 100 - home)
  return (
    <Section title="Matchup predictor" sub="According to ESPN Analytics">
      <View style={{ paddingHorizontal: 16, paddingVertical: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Logo src={game.away.logo} size={28} />
            <Text tnum style={{ fontFamily: scoreFont, fontSize: 30, lineHeight: 32 }}>{away.toFixed(1)}%</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text tnum style={{ fontFamily: scoreFont, fontSize: 30, lineHeight: 32 }}>{home.toFixed(1)}%</Text>
            <Logo src={game.home.logo} size={28} />
          </View>
        </View>
        <SplitBar share={away / (away + home)} away={readable(game.away.color)} home={readable(game.home.color)} />
      </View>
    </Section>
  )
}
