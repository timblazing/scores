import { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import Svg, { G, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg'
import type { Game } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { BALL_ROW, endZoneText, fieldShape, YARD_NUMBERS } from '@/lib/field'
import { playText, type DriveView } from '@/lib/football'
import { gameColors } from '@/lib/sky'
import { colors, fonts, ROW, ruled, sizes } from '@/theme'
import { Display, Logo, Muted, Section, Text } from '../ui'

type Any = any

const AnimatedLine = Animated.createAnimatedComponent(Line)
const AnimatedRect = Animated.createAnimatedComponent(Rect)

/** The drive being played, or the last one until the next begins: on the field, in words, then its plays. */
export function Drive({ game, drive }: { game: Game; drive: DriveView }) {
  const [width, setWidth] = useState(0)
  const last = drive.kind === 'last'
  const summary = [last && 'Last drive', drive.summary].filter(Boolean).join(', ')
  return (
    <View>
      {drive.ball != null ? (
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={last ? `${drive.team.name}’s last drive` : `${drive.team.name} ball, ${drive.title}`}
          onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
          style={{ height: fieldShape(0, FIELD, TOP).height }}
        >
          {/* Another drive starts in its place instead of sliding across the field. */}
          {width > 0 ? <Field key={`${drive.team.id}${drive.kind}${drive.start}`} width={width} game={game} drive={drive} ball={drive.ball} /> : null}
        </View>
      ) : null}
      <View style={{ marginTop: 14, gap: 4 }}>
        <Display accessibilityRole="header" size={sizes.figure}>
          {drive.title}
        </Display>
        {summary ? <Muted>{summary}</Muted> : null}
      </View>
      <View style={{ marginTop: 18 }}>
        <DrivePlays key={drive.plays.at(-1)?.id} title={last ? 'Last drive' : 'This drive'} plays={drive.plays} count={drive.summary?.match(/^\d+ plays/)?.[0]} />
      </View>
    </View>
  )
}

const LATEST = 3

/** `count` is ESPN's, which leaves out kickoffs and penalties. */
function DrivePlays({ title, plays, count = 'plays' }: { title: string; plays: Any[]; count?: string }) {
  const [all, setAll] = useState(false)
  const shown = all ? plays : plays.slice(0, LATEST)
  return (
    <Section title={title}>
      {shown.map((p, i) => (
        <PlayRow key={p.id} play={p} last={i === shown.length - 1} />
      ))}
      {plays.length > LATEST ? <MoreButton label={all ? 'Fewer plays' : `All ${count}`} expanded={all} onPress={() => setAll(!all)} /> : null}
    </Section>
  )
}

/** Under a short list: the rest of it. */
export function MoreButton({ label, expanded, onPress }: { label: string; expanded?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={onPress} style={({ pressed }) => ({ alignSelf: 'flex-start', paddingVertical: 11, paddingRight: 16, opacity: pressed ? 0.5 : 1 })}>
      <Text strong color={colors.mute}>
        {label}
      </Text>
    </Pressable>
  )
}

/** A play in a few words, where it began, and what it gained. */
function PlayRow({ play, last }: { play: Any; last: boolean }) {
  const { text, yards } = playText(play)
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: ROW }, !last && ruled]}>
      <View style={{ flex: 1, gap: 1 }}>
        <Text>{text}</Text>
        <Muted tnum size={sizes.small}>
          {[play.start?.downDistanceText, play.clock?.displayValue].filter(Boolean).join(', ')}
        </Muted>
      </View>
      {yards !== undefined ? (
        <Display size={sizes.points} color={yards > 0 ? colors.ink : colors.mute}>
          {yards > 0 ? `+${yards}` : yards}
        </Display>
      ) : null}
    </View>
  )
}

const TOP = 34
const FIELD = 104
const BAR = 9
const LOGO = 30
const BALL = 12

// The system's Reduce Motion setting turns this off.
const slide = { duration: 700, easing: Easing.out(Easing.cubic) }

/** The field from the near sideline, the away team going right: the drive as a bar with a gap at each play, the ball, and the line to reach. The ball slides to each new spot. */
function Field({ width, game, drive, ball }: { width: number; game: Game; drive: DriveView; ball: number }) {
  const { favs } = useFavorites()
  const team = gameColors(game, favs)
  const shape = fieldShape(width, FIELD, TOP)
  const { x, y, zone } = shape
  const { start, firstDown, kind } = drive
  const color = drive.team === game.away ? team.away : team.home
  const row = y(BALL_ROW)
  const line = (yard: number) => ({ x1: x(yard, 0), x2: x(yard, 1), y1: y(0), y2: y(1) })

  const at = useSharedValue(start ?? ball)
  useEffect(() => {
    at.set(withTiming(ball, slide))
  }, [at, ball])
  // Along one row of the field a yard is always as wide, so the moving parts only need where a row starts and how far a yard goes.
  const [far, near, mid] = [0, 1, BALL_ROW].map((t) => ({ from: x(0, t), yard: x(1, t) - x(0, t) }))
  const [farFrom, farYard, nearFrom, nearYard, midFrom, midYard] = [far.from, far.yard, near.from, near.yard, mid.from, mid.yard]
  const from = midFrom + midYard * (start ?? ball)
  const barProps = useAnimatedProps(() => {
    const to = midFrom + midYard * at.get()
    return { x: Math.min(from, to), width: Math.abs(to - from) }
  })
  const lineProps = useAnimatedProps(() => ({ x1: farFrom + farYard * at.get(), x2: nearFrom + nearYard * at.get() }))
  const ballProps = useAnimatedProps(() => ({ x: midFrom + midYard * at.get() - BALL / 2 }))
  const logoStyle = useAnimatedStyle(() => ({ transform: [{ translateX: Math.max(0, Math.min(width - LOGO, farFrom + farYard * at.get() - LOGO / 2)) }] }))

  return (
    <>
      <Svg width={width} height={shape.height} pointerEvents="none">
        {Array.from({ length: 10 }, (_, i) => (
          <Polygon key={i} points={zone(i * 10, i * 10 + 10)} fill={i % 2 ? colors.field : colors.band} />
        ))}
        <Polygon points={drive.dir > 0 ? zone(80, 100) : zone(0, 20)} fill={colors.bad} fillOpacity={0.1} />
        {(['away', 'home'] as const).map((side) => {
          const name = endZoneText(shape, side, game[side])
          return (
            <G key={side}>
              <Polygon points={side === 'away' ? zone(-10, 0) : zone(100, 110)} fill={team[side]} />
              <SvgText transform={name.transform} y={name.size * 0.36} textAnchor="middle" fontFamily={fonts.display} fontSize={name.size} fill={colors.ink}>
                {name.text}
              </SvgText>
            </G>
          )
        })}
        {Array.from({ length: 11 }, (_, i) => (
          <Line key={i} {...line(i * 10)} stroke={colors.ink} strokeOpacity={i % 10 ? 0.16 : 0.5} />
        ))}
        {YARD_NUMBERS.map((n) => (
          <SvgText key={n.yard} x={x(n.yard, 0.92)} y={y(0.93)} textAnchor="middle" fontFamily={fonts.display} fontSize={13} fill={colors.ink} fillOpacity={0.4}>
            {n.label}
          </SvgText>
        ))}
        {firstDown != null ? <Line {...line(firstDown)} stroke={colors.ink} strokeWidth={2} strokeDasharray="5 4" /> : null}
        {start != null ? (
          <>
            <Line {...line(start)} stroke={color} strokeWidth={2} />
            <AnimatedRect animatedProps={barProps} y={row - BAR / 2} height={BAR} fill={color} />
            {drive.ticks.map((t) => (
              <Rect key={t} x={x(t, BALL_ROW) - 1} y={row - BAR / 2} width={2} height={BAR} fill={colors.ground} />
            ))}
          </>
        ) : null}
        {kind === 'now' ? (
          <>
            <AnimatedLine animatedProps={lineProps} y1={y(0)} y2={y(1)} stroke={colors.ink} strokeWidth={2} />
            <AnimatedRect animatedProps={ballProps} y={row - BALL / 2} width={BALL} height={BALL} fill={colors.ink} />
          </>
        ) : null}
      </Svg>
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', top: 0, left: 0, width: LOGO, height: LOGO, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.ground, alignItems: 'center', justifyContent: 'center' }, logoStyle]}
      >
        <Logo src={drive.team.logo} size={LOGO - 8} />
      </Animated.View>
    </>
  )
}
