import { Link } from 'expo-router'
import { Pressable, View } from 'react-native'
import { hasLost, hasPossession, type Game, type Side } from '@/lib/espn'
import { topStatus } from '@/lib/gameText'
import { sizes } from '@/theme'
import { Rank } from './GameRow'
import { Display, Logo, Muted, Possession } from './ui'

/** The game at the top of a page. On its own page the teams link to theirs; elsewhere the page makes it a link to the game. */
export function Duel({ game, own }: { game: Game; own?: boolean }) {
  const { status, meta } = topStatus(game, own)
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row' }}>
        <TopTeam side={game.away} game={game} own={own} />
        <TopTeam side={game.home} game={game} own={own} home />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'baseline', gap: 10 }}>
        <Display size={sizes.clock}>{status}</Display>
        {meta ? (
          <Muted numberOfLines={1} style={{ flexShrink: 1 }}>
            {meta}
          </Muted>
        ) : null}
      </View>
    </View>
  )
}

function TopTeam({ side, game, own, home }: { side: Side; game: Game; own?: boolean; home?: boolean }) {
  const dim = { opacity: hasLost(game, side) ? 0.5 : 1 }
  const team = (
    <View style={{ alignItems: 'center', gap: 8 }}>
      <Logo src={side.logo} size={76} />
      <View style={[{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }, dim]}>
        <Rank side={side} />
        <Display numberOfLines={1} size={sizes.name} style={{ flexShrink: 1 }}>
          {side.name}
        </Display>
      </View>
    </View>
  )
  const ball = hasPossession(game, side) ? <Possession point={home ? 'right' : 'left'} height={12} /> : null
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 4, gap: 5 }}>
      {own ? (
        <Link href={`/team/${game.league}/${side.id}`} asChild>
          <Pressable>{team}</Pressable>
        </Link>
      ) : (
        team
      )}
      {game.state !== 'pre' ? (
        <View style={dim}>
          <Display size={sizes.score}>{side.score}</Display>
          <View style={[{ position: 'absolute', top: 0, bottom: 0, justifyContent: 'center' }, home ? { right: '100%', marginRight: 10 } : { left: '100%', marginLeft: 10 }]}>{ball}</View>
        </View>
      ) : null}
    </View>
  )
}

/** The score in the bar of a game page, once the big one has scrolled away. */
export function SmallDuel({ game }: { game: Game }) {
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
      <Muted size={sizes.small} style={{ marginHorizontal: 4 }}>
        {status}
      </Muted>
      <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 8 }}>{side(game.home)}</View>
    </View>
  )
}
