import { Link } from 'expo-router'
import type { ReactNode } from 'react'
import { Pressable, Share, View } from 'react-native'
import { hasLost, hasPossession, LEAGUES, type Game, type Side } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { rowStatus } from '@/lib/gameText'
import { colors, ruled, sizes } from '@/theme'
import { Display, FitName, FollowingStar, Logo, Muted, Possession, Text, toggleFollow } from './ui'

/** A college ranking, small and quiet before the name. */
export const Rank = ({ side }: { side: Side }) => (side.rank ? <Muted size={sizes.caption}>{side.rank}</Muted> : null)

/** What marks a live game anywhere: its quarter and clock on a white block. */
export function Live({ children, size = sizes.period }: { children: string; size?: number }) {
  return (
    <View style={{ backgroundColor: colors.ink, paddingHorizontal: size * 0.32, paddingTop: size * 0.17, paddingBottom: size * 0.1 }}>
      <Display numberOfLines={1} size={size} color={colors.ground}>
        {children}
      </Display>
    </View>
  )
}

function TeamLine({ side, game, star = true }: { side: Side; game: Game; star?: boolean }) {
  const { isFav } = useFavorites()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: 26, gap: 10 }}>
      <Logo src={side.logo} />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, opacity: hasLost(game, side) ? 0.5 : 1 }}>
        <Rank side={side} />
        <FitName league={game.league} name={side.name} abbr={side.abbr} style={{ flexShrink: 1 }} />
        {star && isFav(game.league, side.id) ? <FollowingStar /> : null}
        {hasPossession(game, side) ? <Possession /> : null}
        <View style={{ flex: 1 }} />
        {game.state !== 'pre' ? <Display size={sizes.points}>{side.score}</Display> : null}
      </View>
    </View>
  )
}

export function shareGame(game: Game) {
  const url = `https://www.espn.com/${LEAGUES[game.league].slug}/game/_/gameId/${game.id}`
  const { away, home } = game
  const message = game.state === 'pre' ? `${away.name} at ${home.name}` : `${away.name} ${away.score ?? ''}, ${home.name} ${home.score ?? ''}, ${game.shortDetail}`
  Share.share({ message, url })
}

/** Opens a game; a long press previews it, with follow and share. */
export function GameLink({ game, children }: { game: Game; children: ReactNode }) {
  const { isFav } = useFavorites()
  return (
    <Link href={`/game/${game.league}/${game.id}`} asChild>
      <Link.Trigger>
        {/* Link asChild drops a function style, so layout lives on a plain View inside. */}
        <Pressable>{children}</Pressable>
      </Link.Trigger>
      <Link.Preview />
      <Link.Menu>
        {[game.away, game.home].map((s) => {
          const on = isFav(game.league, s.id)
          return (
            <Link.MenuAction
              key={s.id}
              title={`${on ? 'Unfollow' : 'Follow'} ${s.name}`}
              icon={on ? 'star.slash' : 'star'}
              onPress={() => toggleFollow({ league: game.league, id: s.id, abbr: s.abbr, name: s.displayName || s.name }, on)}
            />
          )
        })}
        <Link.MenuAction title="Share" icon="square.and.arrow.up" onPress={() => shareGame(game)} />
      </Link.Menu>
    </Link>
  )
}

/** A game in any list. `dated` adds the day when the list mixes days. `star={false}` where every game is a followed team's. */
export function GameRow({ game, dated, star, last }: { game: Game; dated?: boolean; star?: boolean; last?: boolean }) {
  const { status, meta, look } = rowStatus(game, dated)
  return (
    <GameLink game={game}>
      <View style={[{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }, !last && ruled]}>
        <View style={{ flex: 1, gap: 4 }}>
          <TeamLine side={game.away} game={game} star={star} />
          <TeamLine side={game.home} game={game} star={star} />
        </View>
        <View style={{ width: 96, paddingLeft: 8, alignItems: 'flex-end', gap: look === 'live' ? 4 : 2 }}>
          {look === 'live' ? (
            <Live>{status}</Live>
          ) : (
            <Text strong numberOfLines={1} color={look === 'quiet' ? colors.mute : colors.ink}>
              {status}
            </Text>
          )}
          {meta ? (
            <Muted size={sizes.small} numberOfLines={1}>
              {meta}
            </Muted>
          ) : null}
        </View>
      </View>
    </GameLink>
  )
}
