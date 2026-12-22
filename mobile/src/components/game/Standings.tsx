import { Link } from 'expo-router'
import { Pressable, View } from 'react-native'
import { img, type Game } from '@/lib/espn'
import { colors } from '@/theme'
import { Divider, Logo, Muted, Text } from '../ui'
import { Section } from './sections'

type Any = any

const STANDING_COLS: [string, string][] = [
  ['CONF', 'CONF'],
  ['overall', 'OVR'],
  ['W', 'W'],
  ['L', 'L'],
  ['T', 'T'],
  ['PCT', 'PCT'],
  ['GB', 'GB'],
]

export function Standings({ raw, game }: { raw: Any; game: Game }) {
  const s = raw.standings
  const groups: Any[] = (s?.groups ?? []).filter((g: Any) => g.standings?.entries?.length)
  if (!groups.length) return null
  return (
    <Section title={s.header ?? 'Standings'} divider={false}>
      {groups.map((g, gi) => {
        const entries: Any[] = g.standings.entries
        const statOf = (e: Any, key: string) => e.stats?.find((x: Any) => x.abbreviation === key)?.displayValue
        const cols = STANDING_COLS.filter(([key]) => entries.some((e) => statOf(e, key) != null)).filter(([key]) => key !== 'T' || entries.some((e) => Number(statOf(e, 'T')) > 0))
        return (
          <View key={gi} style={{ marginTop: gi ? 8 : 0 }}>
            {g.conferenceHeader && g.conferenceHeader !== g.divisionHeader ? <Muted style={{ paddingHorizontal: 16, paddingBottom: 6, fontSize: 12, fontWeight: '600' }}>{g.conferenceHeader}</Muted> : null}
            <Divider />
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 9 }}>
              <Text style={{ flex: 1, fontSize: 12, fontWeight: '800', letterSpacing: 0.3 }}>{String(g.divisionHeader ?? g.header ?? '').toUpperCase()}</Text>
              {cols.map(([key, label]) => (
                <Text key={key} style={{ width: 46, textAlign: 'center', fontSize: 11, fontWeight: '700', color: colors.faint }}>
                  {label}
                </Text>
              ))}
            </View>
            {entries.map((e) => {
              const mine = String(e.id) === game.home.id || String(e.id) === game.away.id
              const logo = e.logo?.find((l: Any) => l.rel?.includes('dark'))?.href ?? e.logo?.[0]?.href
              return (
                <Link key={e.id} href={`/team/${game.league}/${e.id}`} asChild>
                  <Pressable style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: 0.5, borderTopColor: colors.line, backgroundColor: mine ? colors.line : 'transparent' }}>
                    <Logo src={img(logo, 40)} size={20} />
                    <Text numberOfLines={1} style={{ flex: 1, marginLeft: 10, fontSize: 14, fontWeight: mine ? '700' : '400', color: mine ? colors.fg : colors.muted }}>
                      {e.team}
                    </Text>
                    {cols.map(([key]) => (
                      <Text key={key} tnum style={{ width: 46, textAlign: 'center', fontSize: 13, fontWeight: mine ? '700' : '400', color: mine ? colors.fg : colors.muted }}>
                        {statOf(e, key) ?? '-'}
                      </Text>
                    ))}
                  </Pressable>
                </Link>
              )
            })}
          </View>
        )
      })}
      <View style={{ height: 8 }} />
    </Section>
  )
}
