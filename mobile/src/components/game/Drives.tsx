import { View } from 'react-native'
import type { Game } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { driveBars, shortScore } from '@/lib/football'
import { gameColors } from '@/lib/sky'
import { colors, ROW, ruled, sizes } from '@/theme'
import { Display, Muted, Section, Text } from '../ui'
import { LineScore } from './LineScore'
import { periodLabel } from './teams'

type Any = any

const LATEST = 8

/** The latest drives as bars on the field, away goal line on the left. Scoring drives and the live one stand out. */
export function Drives({ raw, game }: { raw: Any; game: Game }) {
  const { favs } = useFavorites()
  const team = gameColors(game, favs)
  const drives = driveBars(raw, game).slice(0, LATEST)
  if (!drives.length) return null
  return (
    <Section title="Drives">
      <View style={{ paddingTop: 8 }}>
        {drives.map((d) => {
          const on = d.scored || d.live
          const width = Math.max(1.5, Math.abs(d.to - d.from))
          return (
            <View key={d.id} accessible accessibilityLabel={`${d.side.name}, ${d.result}`} style={{ flexDirection: 'row', alignItems: 'center', height: 26, gap: 10 }}>
              <Muted tnum numberOfLines={1} size={sizes.small} style={{ width: 68 }}>
                {d.period > 4 ? periodLabel(d.period) : `${periodLabel(d.period)} ${d.clock}`}
              </Muted>
              <View style={{ flex: 1, height: 26, justifyContent: 'center' }}>
                {Array.from({ length: 11 }, (_, i) => (
                  <View key={i} style={{ position: 'absolute', top: 0, bottom: 0, left: `${i * 10}%`, width: 1, backgroundColor: colors.line }} />
                ))}
                <View style={{ position: 'absolute', left: `${Math.min(d.from, d.to, 100 - width)}%`, width: `${width}%`, height: 8, backgroundColor: d.side === game.away ? team.away : team.home, opacity: on ? 1 : 0.6 }} />
              </View>
              <Text numberOfLines={1} size={sizes.small} color={on ? colors.ink : colors.mute} style={{ width: 84 }}>
                {d.result}
              </Text>
            </View>
          )
        })}
      </View>
    </Section>
  )
}

/** Points by quarter, then every score, latest first. */
export function Scoring({ raw, game }: { raw: Any; game: Game }) {
  const plays: Any[] = [...(raw.scoringPlays ?? [])].reverse()
  if (!plays.length && !game.home.linescores.length) return null
  return (
    <Section title="Scoring">
      <LineScore game={game} />
      <View style={plays.length ? { borderTopWidth: 1, borderTopColor: colors.line } : undefined}>
        {plays.map((p, i) => (
          <View key={p.id} style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 42, paddingVertical: ROW }, i < plays.length - 1 && ruled]}>
            <Display numberOfLines={1} style={{ width: 56 }}>
              {p.awayScore}–{p.homeScore}
            </Display>
            <Text style={{ flex: 1 }}>
              {shortScore(p.text ?? '')}
            </Text>
            <Muted size={sizes.small}>
              {periodLabel(p.period?.number)} {p.clock?.displayValue !== '0:00' && p.clock?.displayValue}
            </Muted>
          </View>
        ))}
      </View>
    </Section>
  )
}
