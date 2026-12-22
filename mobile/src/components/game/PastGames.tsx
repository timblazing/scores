import { Link } from 'expo-router'
import { Pressable, View } from 'react-native'
import { teamLogo, type Game } from '@/lib/espn'
import { monthDay } from '@/lib/format'
import { colors } from '@/theme'
import { Divider, Logo, Muted, Text } from '../ui'
import { entryFor, Section, TeamHeading } from './sections'

type Any = any

export function LastFive({ raw, game }: { raw: Any; game: Game }) {
  const teams: Any[] = raw.lastFiveGames ?? []
  if (!teams.length) return null
  return (
    <Section title="Last five games" divider={false}>
      <View style={{ paddingHorizontal: 16, paddingBottom: 12, gap: 14 }}>
        {[game.away, game.home].map((side) => {
          const t = entryFor(teams, side)
          if (!t?.events?.length) return null
          return (
            <View key={side.id}>
              <TeamHeading side={side} />
              {t.events.map((e: Any) => (
                <Link key={e.id} href={`/game/${game.league}/${e.id}`} asChild>
                  <Pressable style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 0.5, borderTopColor: colors.lineStrong }}>
                    <Text tnum style={{ width: 48, fontSize: 13, color: colors.faint }}>{monthDay(e.gameDate)}</Text>
                    <Text style={{ width: 22, fontSize: 13, color: colors.faint }}>{e.atVs}</Text>
                    <Logo src={teamLogo(game.league, e.opponent?.abbreviation, 32, e.opponent?.id)} size={18} />
                    <Text style={{ flex: 1, marginLeft: 6, fontSize: 13 }}>{e.opponent?.abbreviation}</Text>
                    <Text tnum style={{ fontSize: 13 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: e.gameResult === 'W' ? colors.win : e.gameResult === 'L' ? colors.bad : colors.muted }}>{e.gameResult}</Text> {e.score}
                    </Text>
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

export function SeasonSeries({ raw, game }: { raw: Any; game: Game }) {
  const s = (raw.seasonseries ?? [])[0]
  if (!s?.events?.length || s.events.length < 2) return null
  return (
    <Section title={s.title ?? 'Season series'} action={s.summary ? <Muted style={{ fontSize: 12 }}>{s.summary}</Muted> : null}>
      {s.events.map((e: Any, i: number) => {
        const away = e.competitors?.find((c: Any) => c.homeAway === 'away')
        const home = e.competitors?.find((c: Any) => c.homeAway === 'home')
        const done = e.statusType?.completed ?? e.status?.type?.completed
        const current = String(e.id) === game.id
        return (
          <View key={e.id}>
            {i > 0 && <Divider />}
            <Link href={`/game/${game.league}/${e.id}`} asChild>
              <Pressable style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 11, backgroundColor: current ? colors.raised : 'transparent' }}>
                <View style={{ width: 84, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Logo src={teamLogo(game.league, away?.team?.abbreviation, 32, away?.team?.id)} size={22} />
                  <Text tnum style={{ fontSize: 14, fontWeight: done || Number(away?.score) > 0 ? '600' : '400' }}>
                    {done || Number(away?.score) > 0 ? away?.score : away?.team?.abbreviation}
                  </Text>
                </View>
                <Muted style={{ fontSize: 12 }}>{e.statusType?.shortDetail ?? e.status?.type?.shortDetail ?? ''}</Muted>
                <View style={{ width: 84, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
                  <Text tnum style={{ fontSize: 14, fontWeight: done || Number(home?.score) > 0 ? '600' : '400' }}>
                    {done || Number(home?.score) > 0 ? home?.score : home?.team?.abbreviation}
                  </Text>
                  <Logo src={teamLogo(game.league, home?.team?.abbreviation, 32, home?.team?.id)} size={22} />
                </View>
              </Pressable>
            </Link>
          </View>
        )
      })}
    </Section>
  )
}
