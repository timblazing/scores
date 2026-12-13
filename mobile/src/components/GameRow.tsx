import type { ReactNode } from 'react'
import { Link } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { Pressable, Share, View } from 'react-native'
import { LEAGUES, type Game, type Side } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { dayLabel, shortDate, time, ymd } from '@/lib/format'
import { Divider, Logo, Text, toggleFollow } from './ui'
import { colors, scoreFont } from '@/theme'

const LOST = 'rgba(245,245,245,0.45)'

/** One team line, ESPN-style: logo, rank and name, possession, score on the right. */
function Team({ game, side, other }: { game: Game; side: Side; other: Side }) {
  const lost = game.state === 'post' && Number(side.score) < Number(other.score)
  const ball = game.state === 'in' && game.situation?.possessionId === side.id
  const name = game.league === 'cfb' ? side.location || side.name : side.name
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 30 }}>
      <Logo src={side.logo} size={24} />
      <Text numberOfLines={1} style={{ flexShrink: 1, fontSize: 15, fontWeight: '600', color: lost ? LOST : colors.fg }}>
        {side.rank ? <Text tnum style={{ fontSize: 11, fontWeight: '500', color: colors.muted }}>{side.rank} </Text> : null}
        {name}
      </Text>
      {ball ? <SymbolView name="football.fill" size={11} tintColor={colors.muted} /> : null}
      <View style={{ flex: 1 }} />
      {game.state !== 'pre' ? (
        <Text tnum style={{ fontFamily: scoreFont, fontSize: 22, lineHeight: 26, minWidth: 28, textAlign: 'right', color: lost ? LOST : colors.fg }}>
          {side.score}
        </Text>
      ) : null}
    </View>
  )
}

const line = { fontSize: 12, color: colors.muted } as const

function Status({ game, showDay }: { game: Game; showDay?: boolean }) {
  const sit = game.situation
  if (game.state === 'in')
    return (
      <>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.live }} />
          <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '600', flexShrink: 1 }}>{game.shortDetail}</Text>
        </View>
        {sit?.downDistance ? <Text numberOfLines={1} style={line}>{sit.downDistance}</Text> : null}
        {sit?.spot ? <Text numberOfLines={1} style={line}>{sit.spot}</Text> : null}
      </>
    )
  if (game.state === 'post') return <Text style={{ fontSize: 13, fontWeight: '600' }}>{game.shortDetail}</Text>
  const date = ymd(new Date(game.date))
  const label = dayLabel(date)
  const day = showDay ? (label === 'Today' || label === 'Tomorrow' ? label : `${label}, ${shortDate(date)}`) : 'Today'
  return (
    <>
      {day !== 'Today' ? <Text numberOfLines={1} style={line}>{day}</Text> : null}
      <Text style={{ fontSize: 13, fontWeight: '600' }}>
        {game.timeTBD ? 'TBD' : /postponed|canceled|delayed/i.test(game.detail) ? game.shortDetail : time(game.date)}
      </Text>
      {game.odds?.details ? <Text numberOfLines={1} style={line}>{game.odds.details}</Text> : null}
    </>
  )
}

function shareGame(game: Game) {
  const url = `https://www.espn.com/${LEAGUES[game.league].slug}/game/_/gameId/${game.id}`
  const { away, home } = game
  const line = game.state === 'pre' ? `${away.abbr} at ${home.abbr}` : `${away.abbr} ${away.score ?? ''}, ${home.abbr} ${home.score ?? ''} · ${game.shortDetail}`
  Share.share({ message: line, url })
}

export function GameRow({ game, showDay }: { game: Game; showDay?: boolean }) {
  const { isFav } = useFavorites()
  return (
    <Link href={`/game/${game.league}/${game.id}`} asChild>
      <Link.Trigger>
        <Pressable style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4, paddingVertical: 12, opacity: pressed ? 0.6 : 1 })}>
          <View style={{ flex: 1, gap: 6 }}>
            <Team game={game} side={game.away} other={game.home} />
            <Team game={game} side={game.home} other={game.away} />
          </View>
          <View style={{ width: 96, gap: 2 }}>
            <Status game={game} showDay={showDay} />
          </View>
        </Pressable>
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

/** Flat ESPN-style list: hairlines between games, no card. `showDay` labels upcoming games that aren't today with their day. */
export function GameList({ games, showDay, header, footer }: { games: Game[]; showDay?: boolean; header?: ReactNode; footer?: ReactNode }) {
  return (
    <View>
      {header}
      {games.map((g, i) => (
        <View key={g.id}>
          {i > 0 && <Divider />}
          <GameRow game={g} showDay={showDay} />
        </View>
      ))}
      {footer}
    </View>
  )
}
