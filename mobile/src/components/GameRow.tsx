import type { ReactNode } from 'react'
import { Link } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { Pressable, Share, View } from 'react-native'
import { LEAGUES, type Game, type Side } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { dayLabel, shortDate, time, ymd } from '@/lib/format'
import { Logo, Text, toggleFollow } from './ui'
import { colors, scoreFont } from '@/theme'

const LOST = 'rgba(245,245,245,0.45)'

/** One team line, ESPN-style: logo, rank and name, possession, score on the right. */
function Team({ game, side, other }: { game: Game; side: Side; other: Side }) {
  const lost = game.state === 'post' && Number(side.score) < Number(other.score)
  const ball = game.state === 'in' && game.situation?.possessionId === side.id
  const name = game.league === 'cfb' ? side.location || side.name : side.name
  const tone = lost ? LOST : colors.fg
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: 30 }}>
      <Logo src={side.logo} size={26} />
      <Text numberOfLines={1} style={{ flexShrink: 1, marginLeft: 10, fontSize: 16, fontWeight: '600', color: tone }}>
        {side.rank ? <Text tnum style={{ fontSize: 11, fontWeight: '500', color: colors.faint }}>{side.rank} </Text> : null}
        {name}
      </Text>
      {ball ? <SymbolView name="football.fill" size={11} tintColor={colors.muted} style={{ marginLeft: 6 }} /> : null}
      <View style={{ flex: 1, minWidth: 8 }} />
      {game.state !== 'pre' ? (
        <Text tnum style={{ fontFamily: scoreFont, fontSize: 26, lineHeight: 30, minWidth: 32, textAlign: 'right', color: tone }}>
          {side.score}
        </Text>
      ) : null}
    </View>
  )
}

const bold = { fontSize: 13, fontWeight: '600', color: colors.fg } as const
const line = { fontSize: 13, color: colors.muted } as const

/** Right column: live clock, down and spot; final; or day, kickoff and line. */
function Status({ game, showDay }: { game: Game; showDay?: boolean }) {
  const sit = game.situation
  if (game.state === 'in')
    return (
      <>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: colors.live }} />
          <Text numberOfLines={1} style={[bold, { flexShrink: 1 }]}>{game.shortDetail}</Text>
        </View>
        {sit?.downDistance ? <Text numberOfLines={1} style={line}>{sit.downDistance}</Text> : null}
        {sit?.spot ? <Text numberOfLines={1} style={line}>{sit.spot}</Text> : null}
      </>
    )
  if (game.state === 'post') return <Text numberOfLines={1} style={bold}>{game.shortDetail}</Text>
  const date = ymd(new Date(game.date))
  const label = dayLabel(date)
  const day = showDay ? (label === 'Today' || label === 'Tomorrow' ? label : `${label}, ${shortDate(date)}`) : 'Today'
  return (
    <>
      {day !== 'Today' ? <Text numberOfLines={1} style={line}>{day}</Text> : null}
      <Text numberOfLines={1} style={bold}>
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
        {/* Link asChild drops a function style, so layout lives on a plain View. */}
        <Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Team game={game} side={game.away} other={game.home} />
              <Team game={game} side={game.home} other={game.away} />
            </View>
            <View style={{ width: 92, marginLeft: 14, gap: 2, justifyContent: 'center' }}>
              <Status game={game} showDay={showDay} />
            </View>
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
          {i > 0 && <View style={{ height: 0.5, backgroundColor: colors.line }} />}
          <GameRow game={g} showDay={showDay} />
        </View>
      ))}
      {footer}
    </View>
  )
}
