import { useMemo, useState } from 'react'
import { View } from 'react-native'
import Svg, { Circle, Path, Rect } from 'react-native-svg'
import { COURT, courtLines, courtText, isCourtPlay, shots } from '@/lib/basketball'
import type { Game } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { sideById } from '@/lib/football'
import { gameColors } from '@/lib/sky'
import { colors, ROW, ruled, sizes } from '@/theme'
import { Display, Heading, Muted, Section, Text } from '../ui'
import { MoreButton } from './Drive'
import { periodLabel } from './teams'

type Any = any

/** Every shot of the game: filled went in, outlined didn't. The latest of a live game has a white edge. */
export function ShotMap({ raw, game, title }: { raw: Any; game: Game; title?: string }) {
  const [width, setWidth] = useState(0)
  const { favs } = useFavorites()
  const team = gameColors(game, favs)
  const list = useMemo(() => shots(raw, game), [raw, game])
  if (!list.length) return null
  const scale = width / COURT.width
  const height = COURT.height * scale
  const latest = game.state === 'in' ? list.at(-1) : undefined
  const count = (side: typeof game.away) => {
    const theirs = list.filter((s) => s.side === side)
    return `${side.name} ${theirs.filter((s) => s.made).length} of ${theirs.length}`
  }
  const line = { stroke: colors.ink, strokeOpacity: 0.28, fill: 'none' }
  return (
    <View>
      {title ? <Heading title={title} /> : null}
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Shots: ${count(game.away)}, ${count(game.home)}`}
        onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
        style={{ aspectRatio: COURT.width / COURT.height, marginTop: title ? 12 : 0, backgroundColor: colors.field }}
      >
        {width > 0 ? (
          <Svg width={width} height={height} pointerEvents="none">
            <Path d={`M${width / 2} 0V${height}`} {...line} />
            <Circle cx={width / 2} cy={height / 2} r={6 * scale} {...line} />
            <Path d={courtLines(scale, false)} {...line} />
            <Path d={courtLines(scale, true)} {...line} />
            {list.map((s) => {
              const color = s.side === game.away ? team.away : team.home
              const size = s === latest ? 9 : 6
              // Close to an edge a mark stays whole.
              const at = (feet: number, room: number) => Math.max(1, Math.min(room - size - 1, feet * scale - size / 2))
              return <Rect key={s.id} x={at(s.x, width)} y={at(s.y, height)} width={size} height={size} fill={s.made ? color : colors.ground} stroke={s === latest ? colors.ink : color} strokeWidth={1.5} />
            })}
          </Svg>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12, marginTop: 8 }}>
        <Muted size={sizes.small}>{count(game.away)}</Muted>
        <Muted size={sizes.small}>Filled went in</Muted>
        <Muted size={sizes.small}>{count(game.home)}</Muted>
      </View>
    </View>
  )
}

const LATEST = 4

/** What just happened, then the last few plays. Baskets show the score. */
export function LatestPlays({ raw, game, onAll }: { raw: Any; game: Game; onAll: () => void }) {
  const plays: Any[] = (raw.plays ?? []).filter(isCourtPlay)
  const last = plays.at(-1)
  if (!last) return null
  return (
    <View style={{ marginTop: -14, gap: 18 }}>
      <Display accessibilityRole="header" size={sizes.figure}>
        {courtText(last)}
      </Display>
      <Section title="Latest plays">
        {plays
          .slice(-LATEST - 1, -1)
          .reverse()
          .map((p, i, shown) => (
            <View key={p.id} style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: ROW }, i < shown.length - 1 && ruled]}>
              <View style={{ flex: 1, gap: 1 }}>
                <Text>{courtText(p)}</Text>
                <Muted tnum size={sizes.small}>
                  {[sideById(game, String(p.team?.id))?.name, `${periodLabel(p.period?.number)} ${p.clock?.displayValue ?? ''}`].filter(Boolean).join(', ')}
                </Muted>
              </View>
              {p.scoringPlay ? (
                <Display size={sizes.points}>
                  {p.awayScore}–{p.homeScore}
                </Display>
              ) : null}
            </View>
          ))}
        <MoreButton label="All plays" onPress={onAll} />
      </Section>
    </View>
  )
}
