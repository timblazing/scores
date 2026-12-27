import { Link } from 'expo-router'
import type { ReactNode } from 'react'
import { Pressable, useWindowDimensions, View } from 'react-native'
import { hasLost, hasPossession, type Game, type Side } from '@/lib/espn'
import { topStatus } from '@/lib/gameText'
import { colors, sizes } from '@/theme'
import { Live, Rank } from './GameRow'
import { Display, Logo, Muted, Possession, Text } from './ui'

/** The scoreboard: the game at the top of a page. On its own page the teams link to theirs; elsewhere the page makes it a link to the game. */
export function Duel({ game, own }: { game: Game; own?: boolean }) {
  const { width } = useWindowDimensions()
  const { status, detail, channel } = topStatus(game, own)
  const live = game.state === 'in'
  // The line under the scoreboard needs something on its left. A live game's own page says the down by the field.
  const line = !(live && own) && !!detail
  // An NBA score needs the room a bigger logo would take.
  const narrow = width < 360
  const small = narrow || [game.away, game.home].some((s) => (s.score?.length ?? 0) > 2)
  const score = (side: Side, home?: boolean) => (
    <View style={{ flexDirection: home ? 'row-reverse' : 'row', alignItems: 'center', gap: narrow ? 6 : small ? 9 : 14 }}>
      <Logo src={side.logo} size={narrow ? 36 : small ? 44 : 56} />
      {game.state !== 'pre' && side.score != null ? (
        <Display size={small ? sizes.title : sizes.score} style={{ opacity: hasLost(game, side) ? 0.5 : 1 }}>
          {side.score}
        </Display>
      ) : null}
    </View>
  )
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        {score(game.away)}
        <View style={{ flexShrink: 1, alignItems: 'center', gap: 6 }}>
          {live ? <Live size={sizes.clock}>{status}</Live> : <Display size={sizes.clock}>{status}</Display>}
          {live && !own && !line ? (
            <Muted size={sizes.small} numberOfLines={1}>
              {channel}
            </Muted>
          ) : null}
        </View>
        {score(game.home, true)}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16, marginTop: 10 }}>
        <TeamName side={game.away} game={game} own={own} />
        <TeamName side={game.home} game={game} own={own} home />
      </View>
      {line ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line }}>
          <Text strong>{detail}</Text>
          <Muted numberOfLines={1} style={{ flexShrink: 1 }}>
            {channel}
          </Muted>
        </View>
      ) : null}
    </View>
  )
}

function TeamName({ side, game, own, home }: { side: Side; game: Game; own?: boolean; home?: boolean }) {
  const row = home ? 'row-reverse' : 'row'
  const timeouts = game.situation?.timeouts?.[home ? 'home' : 'away']
  const link = (children: ReactNode) =>
    own ? (
      <Link href={`/team/${game.league}/${side.id}`} asChild>
        <Pressable hitSlop={8} style={{ flexShrink: 1 }}>
          {children}
        </Pressable>
      </Link>
    ) : (
      children
    )
  return (
    <View style={{ flexShrink: 1, gap: 5 }}>
      <View style={{ flexDirection: row, alignItems: 'center', gap: 7 }}>
        {link(
          <View style={{ flexShrink: 1, flexDirection: 'row', alignItems: 'baseline', gap: 6, opacity: hasLost(game, side) ? 0.5 : 1 }}>
            <Rank side={side} />
            <Display style={{ flexShrink: 1, textAlign: home ? 'right' : 'left' }}>{side.name}</Display>
          </View>,
        )}
        {hasPossession(game, side) ? <Possession point={home ? 'right' : 'left'} height={9} /> : null}
      </View>
      <View style={{ flexDirection: row, alignItems: 'center', gap: 9 }}>
        {side.record ? <Muted size={sizes.small}>{side.record}</Muted> : null}
        {timeouts != null && game.state === 'in' && game.period <= 4 ? <Timeouts left={timeouts} /> : null}
      </View>
    </View>
  )
}

/** Three marks, white for each timeout a football team still has. */
const Timeouts = ({ left }: { left: number }) => (
  <View accessible accessibilityLabel={`${left} timeouts left`} style={{ flexDirection: 'row', gap: 3 }}>
    {[1, 2, 3].map((n) => (
      <View key={n} style={{ width: 12, height: 3, backgroundColor: n <= left ? colors.ink : colors.quiet }} />
    ))}
  </View>
)

/** On each side of the bar: the back button, and Share. */
const BAR_BUTTON = 72
/** A logo and a two-digit score with their gaps, and a letter of the down. */
const BAR_SIDE = 62
const LETTER = 6.4

/** The score in the bar of a game page, once the big one has scrolled away. `down` goes under the clock when it fits. */
export function SmallDuel({ game, down }: { game: Game; down?: string }) {
  const { width } = useWindowDimensions()
  const fits = down && down.length * LETTER <= width - 2 * (BAR_BUTTON + BAR_SIDE)
  const { status } = topStatus(game)
  const side = (s: Side) => (
    <>
      <Logo src={s.logo} size={24} />
      {game.state !== 'pre' ? <Display style={{ opacity: hasLost(game, s) ? 0.5 : 1 }}>{s.score}</Display> : null}
    </>
  )
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {side(game.away)}
      <View style={{ marginHorizontal: 4, alignItems: 'center', gap: 1 }}>
        {game.state === 'in' ? <Live>{status}</Live> : <Muted size={sizes.small}>{status}</Muted>}
        {fits ? (
          <Muted tnum numberOfLines={1} size={sizes.caption}>
            {down}
          </Muted>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 8 }}>{side(game.home)}</View>
    </View>
  )
}
