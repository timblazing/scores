import { Link } from 'expo-router'
import { Pressable, View } from 'react-native'
import { headshot, type Game, type LeagueId } from '@/lib/espn'
import { colors } from '@/theme'
import { Divider, Headshot, Muted, Text } from '../ui'
import { entryFor, Section, TeamTag } from './sections'

type Any = any

export function Leaders({ raw, game, title }: { raw: Any; game: Game; title: string }) {
  const away = entryFor(raw.leaders, game.away)
  const home = entryFor(raw.leaders, game.home)
  const cats: string[] = (away?.leaders ?? home?.leaders ?? []).filter((c: Any) => c.leaders?.length).map((c: Any) => c.name)
  if (!cats.length) return null
  const category = (t: Any, name: string) => t?.leaders?.find((c: Any) => c.name === name)
  return (
    <Section title={title}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 }}>
        <TeamTag side={game.away} size={22} />
        <TeamTag side={game.home} size={22} right />
      </View>
      {cats.slice(0, 5).map((name) => {
        const label = (category(away, name) ?? category(home, name))?.displayName
        const a = category(away, name)?.leaders?.[0]
        const h = category(home, name)?.leaders?.[0]
        return (
          <View key={name}>
            <Divider />
            <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <LeaderShot league={game.league} l={a} />
                <Text tnum style={{ width: 56, marginLeft: 10, fontSize: 22, fontWeight: '800' }}>{a?.mainStat?.value ?? a?.displayValue ?? ''}</Text>
                <Muted numberOfLines={2} style={{ flex: 1, textAlign: 'center', fontSize: 12 }}>{label}</Muted>
                <Text tnum style={{ width: 56, marginRight: 10, fontSize: 22, fontWeight: '800', textAlign: 'right' }}>{h?.mainStat?.value ?? h?.displayValue ?? ''}</Text>
                <LeaderShot league={game.league} l={h} />
              </View>
              <View style={{ flexDirection: 'row', marginTop: 6, gap: 12 }}>
                <LeaderName l={a} />
                <LeaderName l={h} right />
              </View>
            </View>
          </View>
        )
      })}
    </Section>
  )
}

function LeaderShot({ l, league }: { l: Any; league: LeagueId }) {
  if (!l) return <View style={{ width: 44 }} />
  return (
    <Link href={`/player/${league}/${l.athlete?.id}`} asChild>
      <Pressable>
        <Headshot src={headshot(league, l.athlete?.id, 44)} size={44} />
      </Pressable>
    </Link>
  )
}

function LeaderName({ l, right }: { l: Any; right?: boolean }) {
  if (!l) return <View style={{ flex: 1 }} />
  const a = l.athlete ?? {}
  return (
    <View style={{ flex: 1, alignItems: right ? 'flex-end' : 'flex-start' }}>
      <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '600' }}>
        {a.shortName ?? a.displayName} <Text style={{ fontSize: 11, fontWeight: '400', color: colors.faint }}>{a.position?.abbreviation ?? ''}</Text>
      </Text>
      <Muted numberOfLines={1} style={{ fontSize: 12 }}>{l.summary || l.displayValue}</Muted>
    </View>
  )
}
