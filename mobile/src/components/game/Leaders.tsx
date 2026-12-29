import { Link } from 'expo-router'
import { Pressable, View } from 'react-native'
import type { Game, LeagueId } from '@/lib/espn'
import { sentence } from '@/lib/football'
import { leaderText } from '@/lib/gameText'
import { ROW, sizes } from '@/theme'
import { Display, Muted, Rows, Section, Text } from '../ui'
import { forSide } from './teams'

type Any = any

/** Each team's best in a category, on one row. */
export function Leaders({ raw, game, title }: { raw: Any; game: Game; title: string }) {
  const away = forSide(raw.leaders, game.away)
  const home = forSide(raw.leaders, game.home)
  const cats: string[] = (away?.leaders ?? home?.leaders ?? []).filter((c: Any) => c.leaders?.length).map((c: Any) => c.name)
  if (!cats.length) return null
  const category = (t: Any, name: string) => t?.leaders?.find((c: Any) => c.name === name)
  return (
    <Section title={title}>
      <Rows>
        {cats.slice(0, 5).map((name) => {
          const a = category(away, name)
          const h = category(home, name)
          return (
            <View key={name} style={{ flexDirection: 'row', gap: 12, paddingVertical: ROW }}>
              <Leader league={game.league} l={a?.leaders?.[0]} />
              <View pointerEvents="none" style={{ position: 'absolute', top: ROW, left: 0, right: 0, height: sizes.points, alignItems: 'center', justifyContent: 'center' }}>
                <Muted size={sizes.small}>{sentence((a ?? h)?.displayName ?? '')}</Muted>
              </View>
              <Leader league={game.league} l={h?.leaders?.[0]} right />
            </View>
          )
        })}
      </Rows>
    </Section>
  )
}

/** One number, who has it and the rest of their line, in half the row. The stat's name sits between the numbers. */
function Leader({ l, right, league }: { l: Any; right?: boolean; league: LeagueId }) {
  if (!l) return <View style={{ flex: 1 }} />
  const { value, name, position, line } = leaderText(l)
  const textAlign = right ? 'right' : 'left'
  return (
    <View style={{ flex: 1, alignItems: right ? 'flex-end' : 'flex-start' }}>
      <Link href={`/player/${league}/${l.athlete?.id}`} asChild>
        <Pressable hitSlop={8}>
          <View style={{ alignItems: right ? 'flex-end' : 'flex-start', gap: 2 }}>
            <Display size={sizes.points}>{value}</Display>
            <Text size={sizes.small} style={{ textAlign }}>
              {name}
              {position ? <Muted size={sizes.small}> {position}</Muted> : null}
            </Text>
            {line ? (
              <Muted tnum size={sizes.small} style={{ textAlign }}>
                {line}
              </Muted>
            ) : null}
          </View>
        </Pressable>
      </Link>
    </View>
  )
}
