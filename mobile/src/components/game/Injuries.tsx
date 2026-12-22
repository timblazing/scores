import { Link } from 'expo-router'
import { Pressable, View } from 'react-native'
import { headshot, type Game } from '@/lib/espn'
import { monthDay } from '@/lib/format'
import { colors } from '@/theme'
import { Headshot, Muted, Text } from '../ui'
import { entryFor, Section, TeamHeading } from './sections'

type Any = any

export function Injuries({ raw, game }: { raw: Any; game: Game }) {
  const teams: Any[] = (raw.injuries ?? []).filter((t: Any) => t.injuries?.length)
  if (!teams.length) return null
  return (
    <Section title="Injury report" divider={false}>
      <View style={{ paddingHorizontal: 16, paddingBottom: 12, gap: 14 }}>
        {[game.away, game.home].map((side) => {
          const t = entryFor(teams, side)
          if (!t) return null
          return (
            <View key={side.id}>
              <TeamHeading side={side} />
              {t.injuries.map((i: Any, idx: number) => (
                <Link key={`${i.athlete?.id}${i.status}${idx}`} href={`/player/${game.league}/${i.athlete?.id}`} asChild>
                  <Pressable style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, borderTopWidth: 0.5, borderTopColor: colors.lineStrong }}>
                    <Headshot src={headshot(game.league, i.athlete?.id, 32)} size={32} />
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '500' }}>
                        {i.athlete?.displayName} <Text style={{ fontSize: 12, color: colors.faint, fontWeight: '400' }}>{i.athlete?.position?.abbreviation}</Text>
                      </Text>
                      <Muted numberOfLines={1} style={{ fontSize: 12 }}>{[i.details?.type, i.details?.detail].filter(Boolean).join(' · ') || i.type?.description}</Muted>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ fontSize: 13, fontWeight: '500', color: /out|injured reserve/i.test(i.status) ? colors.bad : colors.warn }}>{i.status}</Text>
                      {i.details?.returnDate ? <Text style={{ fontSize: 11, color: colors.faint }}>Est. {monthDay(i.details.returnDate)}</Text> : null}
                    </View>
                  </Pressable>
                </Link>
              ))}
            </View>
          )
        })}
      </View>
    </Section>
  )
}
