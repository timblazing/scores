import { Link } from 'expo-router'
import { Pressable, View } from 'react-native'
import type { Game, LeagueId } from '@/lib/espn'
import { sentence } from '@/lib/football'
import { ruled, sizes } from '@/theme'
import { Display, Muted, Section, Text } from '../ui'
import { forSide } from './teams'

type Any = any

/** Each team's best in a category, side by side. */
export function Leaders({ raw, game, title }: { raw: Any; game: Game; title: string }) {
  const away = forSide(raw.leaders, game.away)
  const home = forSide(raw.leaders, game.home)
  const cats: string[] = (away?.leaders ?? home?.leaders ?? []).filter((c: Any) => c.leaders?.length).map((c: Any) => c.name)
  if (!cats.length) return null
  const category = (t: Any, name: string) => t?.leaders?.find((c: Any) => c.name === name)
  return (
    <Section title={title}>
      {cats.slice(0, 5).map((name) => {
        const a = category(away, name)
        const h = category(home, name)
        return (
          <View key={name} style={[{ paddingVertical: 10, gap: 2 }, ruled]}>
            <Muted size={sizes.small} style={{ textAlign: 'center' }}>
              {sentence((a ?? h)?.displayName ?? '')}
            </Muted>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Leader league={game.league} l={a?.leaders?.[0]} />
              <Leader league={game.league} l={h?.leaders?.[0]} right />
            </View>
          </View>
        )
      })}
    </Section>
  )
}

function Leader({ l, right, league }: { l: Any; right?: boolean; league: LeagueId }) {
  if (!l) return <View style={{ flex: 1 }} />
  const a = l.athlete ?? {}
  return (
    <View style={{ flex: 1 }}>
      <Link href={`/player/${league}/${a.id}`} asChild>
        <Pressable>
          <View style={{ alignItems: right ? 'flex-end' : 'flex-start', gap: 2 }}>
            <Display size={sizes.section}>{l.mainStat?.value ?? l.displayValue}</Display>
            <Text strong numberOfLines={1}>
              {a.shortName ?? a.displayName}
            </Text>
            <Muted size={sizes.small} numberOfLines={1}>
              {l.summary || l.displayValue}
            </Muted>
          </View>
        </Pressable>
      </Link>
    </View>
  )
}
