import { Link } from 'expo-router'
import { Pressable, useWindowDimensions, View } from 'react-native'
import type { Game, LeagueId } from '@/lib/espn'
import { sentence } from '@/lib/football'
import { ruled, sizes } from '@/theme'
import { Display, Muted, Section, Text } from '../ui'
import { forSide } from './teams'

type Any = any

/** Each team's best in a category, on one row. */
export function Leaders({ raw, game, title }: { raw: Any; game: Game; title: string }) {
  const { width } = useWindowDimensions()
  const away = forSide(raw.leaders, game.away)
  const home = forSide(raw.leaders, game.home)
  const cats: string[] = (away?.leaders ?? home?.leaders ?? []).filter((c: Any) => c.leaders?.length).map((c: Any) => c.name)
  if (!cats.length) return null
  const category = (t: Any, name: string) => t?.leaders?.find((c: Any) => c.name === name)
  const narrow = width < 360
  return (
    <Section title={title}>
      {cats.slice(0, 5).map((name) => {
        const a = category(away, name)
        const h = category(home, name)
        return (
          <View key={name} style={[{ flexDirection: 'row', alignItems: narrow ? 'flex-start' : 'center', gap: 8, paddingVertical: 8 }, ruled]}>
            <Leader league={game.league} l={a?.leaders?.[0]} />
            <Muted size={sizes.small}>{sentence((a ?? h)?.displayName ?? '')}</Muted>
            <Leader league={game.league} l={h?.leaders?.[0]} right />
          </View>
        )
      })}
    </Section>
  )
}

/** One number and who has it. */
function Leader({ l, right, league }: { l: Any; right?: boolean; league: LeagueId }) {
  if (!l) return <View style={{ flex: 1 }} />
  const a = l.athlete ?? {}
  return (
    <View style={{ flex: 1, alignItems: right ? 'flex-end' : 'flex-start' }}>
      <Link href={`/player/${league}/${a.id}`} asChild>
        <Pressable hitSlop={8}>
          <View style={{ alignItems: right ? 'flex-end' : 'flex-start', gap: 2 }}>
            <Display size={sizes.points}>{l.mainStat?.value ?? l.displayValue}</Display>
            <Text size={sizes.small} numberOfLines={1}>
              {a.shortName ?? a.displayName}
            </Text>
          </View>
        </Pressable>
      </Link>
    </View>
  )
}
