import { useMemo, useState } from 'react'
import { View } from 'react-native'
import Svg, { Path, Rect, Text as SvgText } from 'react-native-svg'
import type { Game } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { cleanPlay } from '@/lib/football'
import { gameColors } from '@/lib/sky'
import { chancePaths, nearest, placeScores, winChance, type Moment } from '@/lib/winChance'
import { colors, fonts, sizes } from '@/theme'
import { Display, Muted, Section, Text } from '../ui'
import { periodLabel } from './teams'

type Any = any

const HEIGHT = 120
/** Room on the right for the two teams' letters. */
const NAMES = 46
const SCORE = { width: 32, height: 13 }

/** Who was winning, all game: away above the middle, home below, each in its sky colour. What's still to play stays empty. Drag along it to read a play. */
export function WinChart({ raw, game }: { raw: Any; game: Game }) {
  const { favs } = useFavorites()
  const team = gameColors(game, favs)
  const [full, setFull] = useState(0)
  const [touched, setTouched] = useState<number>()
  const data = useMemo(() => winChance(raw, game), [raw, game])
  if (!data) return null

  const { list, chance } = data
  const width = Math.max(0, full - NAMES)
  const place = (m: Moment) => ({ x: m.at * width, y: m.home * HEIGHT })
  const points = list.map(place)
  const paths = chancePaths(points, HEIGHT)
  const last = list.at(-1)!
  const now = points.at(-1)!
  const scores = placeScores(
    data.scores.map((m) => ({ ...place(m), text: `${m.play!.awayScore}–${m.play!.homeScore}`, id: m.play!.id })),
    points,
    { width, height: HEIGHT },
    SCORE,
  )
  const at = touched === undefined ? undefined : nearest(list, touched)
  const home = Math.round((at ?? last).home * 100)
  const touch = (locationX: number) => setTouched(locationX / (width || 1))

  return (
    <Section title={chance ? 'Win chance' : 'Score margin'}>
      <View accessible accessibilityRole="image" accessibilityLabel={chance ? `Win chance: ${game.away.name} ${100 - home}%, ${game.home.name} ${home}%` : 'Score margin over the game'}>
        {chance ? (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingTop: 12, paddingBottom: 10 }}>
            <Side name={game.away.name} pct={100 - home} />
            <Side name={game.home.name} pct={home} right />
          </View>
        ) : null}
        <View
          onLayout={(e) => setFull(Math.round(e.nativeEvent.layout.width))}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderGrant={(e) => touch(e.nativeEvent.locationX)}
          onResponderMove={(e) => touch(e.nativeEvent.locationX)}
          onResponderRelease={() => setTouched(undefined)}
          onResponderTerminate={() => setTouched(undefined)}
          style={{ height: HEIGHT }}
        >
          {full > 0 ? (
            <Svg width={full} height={HEIGHT} pointerEvents="none" style={{ overflow: 'visible' }}>
              <Path d={`M0 0H${width}M0 ${HEIGHT}H${width}${data.periods.slice(1).map((p) => `M${p.at * width} 0V${HEIGHT}`).join('')}`} stroke={colors.line} />
              <Path d={paths.away} fill={team.away} />
              <Path d={paths.home} fill={team.home} />
              <Path d={`M0 ${HEIGHT / 2}H${width}`} stroke={colors.ink} strokeOpacity={0.4} strokeDasharray="4 4" />
              <Path d={paths.line} fill="none" stroke={colors.ink} strokeWidth={2} strokeLinejoin="round" />
              {scores.map((s) => (
                <Rect key={s.id} x={s.x - 3} y={s.y - 3} width={6} height={6} fill={colors.ink} />
              ))}
              {scores.map((s) =>
                s.label ? (
                  <SvgText key={s.id} x={s.label.x} y={s.label.y + 5} textAnchor="middle" fill={colors.ink} fontFamily={fonts.display} fontSize={sizes.small}>
                    {s.text}
                  </SvgText>
                ) : null,
              )}
              {game.state === 'in' ? <Rect x={now.x - 4} y={now.y - 4} width={8} height={8} fill={colors.ink} /> : null}
              {at ? <Path d={`M${at.at * width} 0V${HEIGHT}`} stroke={colors.mute} /> : null}
              <SvgText x={full} y={11} textAnchor="end" fill={colors.mute} fontFamily={fonts.text} fontSize={sizes.caption}>
                {game.away.abbr}
              </SvgText>
              <SvgText x={full} y={HEIGHT - 2} textAnchor="end" fill={colors.mute} fontFamily={fonts.text} fontSize={sizes.caption}>
                {game.home.abbr}
              </SvgText>
            </Svg>
          ) : null}
        </View>
        <View style={{ height: 20, marginTop: 6 }}>
          {at?.play ? (
            <Muted size={sizes.caption} numberOfLines={1}>
              <Text strong size={sizes.caption}>
                {at.play.awayScore}–{at.play.homeScore}
              </Text>{' '}
              {periodLabel(at.play.period)} {at.play.clock}, {cleanPlay(at.play.text)}
            </Muted>
          ) : full > 0 ? (
            data.periods.map((p, i) =>
              // A short overtime has no room for its name.
              ((data.periods[i + 1]?.at ?? 1) - p.at) * width < 24 ? null : (
                <Muted key={p.period} size={sizes.caption} style={{ position: 'absolute', left: p.at * width + (i ? 6 : 0) }}>
                  {periodLabel(p.period)}
                </Muted>
              ),
            )
          ) : null}
        </View>
      </View>
    </Section>
  )
}

const Side = ({ name, pct, right }: { name: string; pct: number; right?: boolean }) => (
  <View style={{ flexShrink: 1, flexDirection: right ? 'row-reverse' : 'row', alignItems: 'baseline', gap: 8 }}>
    <Display size={sizes.figure}>{pct}%</Display>
    <Muted numberOfLines={1} style={{ flexShrink: 1 }}>
      {name}
    </Muted>
  </View>
)
