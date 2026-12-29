import { Link } from 'expo-router'
import { Pressable, View } from 'react-native'
import { headshot, teamLogo, type Game } from '@/lib/espn'
import { shortDate, ymd } from '@/lib/format'
import { injuryText } from '@/lib/gameText'
import { ownResult } from '@/lib/players'
import { colors, ruled, sizes } from '@/theme'
import { Display, injuryTone, Logo, Muted, PlayerRow, Rows, Section, Text } from '../ui'
import { forSide, TeamHeading } from './teams'

type Any = any

const day = (iso: string) => shortDate(ymd(new Date(iso)))

export function LastFive({ raw, game }: { raw: Any; game: Game }) {
  const teams: Any[] = raw.lastFiveGames ?? []
  if (!teams.some((t) => t.events?.length)) return null
  return (
    <Section title="Last five games">
      <View style={{ gap: 16 }}>
        {[game.away, game.home].map((side) => (
          <View key={side.id}>
            <TeamHeading side={side} />
            {(forSide(teams, side)?.events ?? []).map((e: Any, i: number, list: Any[]) => (
              <Link key={e.id} href={`/game/${game.league}/${e.id}`} asChild>
                <Pressable>
                  <View style={[{ flexDirection: 'row', alignItems: 'center', height: 40, gap: 8 }, i < list.length - 1 && ruled]}>
                    <Muted size={sizes.small} style={{ width: 52 }}>
                      {day(e.gameDate)}
                    </Muted>
                    <Logo src={teamLogo(game.league, e.opponent?.abbreviation, 40, e.opponent?.id)} size={20} />
                    <Text strong size={sizes.small} style={{ flex: 1 }}>
                      {e.atVs === '@' ? 'at ' : ''}
                      {e.opponent?.abbreviation}
                    </Text>
                    <Text tnum size={sizes.small} color={e.gameResult === 'W' ? colors.good : e.gameResult === 'L' ? colors.bad : colors.ink}>
                      {ownResult(e)}
                    </Text>
                  </View>
                </Pressable>
              </Link>
            ))}
          </View>
        ))}
      </View>
    </Section>
  )
}

/** This season's games between the two teams, when there's more than one. */
export function SeasonSeries({ raw, game }: { raw: Any; game: Game }) {
  const s = raw.seasonseries?.[0]
  if (!(s?.events?.length > 1)) return null
  return (
    <Section title="Season series" note={s.summary}>
      {s.events.map((e: Any, i: number) => {
        const status = e.statusType ?? e.status?.type
        const [away, home] = ['away', 'home'].map((which) => {
          const c = e.competitors?.find((x: Any) => x.homeAway === which)
          // A live 0 is a score; before a game ESPN sends 0 too, and it isn't.
          const played = status?.completed || status?.state === 'in' || Number(c?.score) > 0
          return { abbr: c?.team?.abbreviation, logo: teamLogo(game.league, c?.team?.abbreviation, 48, c?.team?.id), score: played ? c?.score : undefined }
        })
        const team = (t: typeof away, right?: boolean) => (
          <View style={{ flex: 1, flexDirection: right ? 'row-reverse' : 'row', alignItems: 'center', gap: 10 }}>
            <Logo src={t.logo} />
            <Display>{t.abbr}</Display>
            {t.score != null ? <Display>{t.score}</Display> : null}
          </View>
        )
        return (
          <Link key={e.id} href={`/game/${game.league}/${e.id}`} asChild>
            <Pressable>
              <View style={[{ flexDirection: 'row', alignItems: 'center', height: 44, gap: 12 }, i < s.events.length - 1 && ruled]}>
                {team(away)}
                <Muted size={sizes.small}>{String(e.id) === game.id ? 'This game' : status?.state === 'in' ? status.shortDetail : day(e.date)}</Muted>
                {team(home, true)}
              </View>
            </Pressable>
          </Link>
        )
      })}
    </Section>
  )
}

export function Injuries({ raw, game }: { raw: Any; game: Game }) {
  const teams: Any[] = (raw.injuries ?? []).filter((t: Any) => t.injuries?.length)
  if (!teams.length) return null
  return (
    <Section title="Injuries">
      <View style={{ gap: 20 }}>
        {[game.away, game.home].map((side) => {
          const list: Any[] = forSide(teams, side)?.injuries ?? []
          if (!list.length) return null
          return (
            <View key={side.id}>
              <TeamHeading side={side} />
              <Rows>
                {list.map((i, n) => (
                  <PlayerRow
                    key={`${i.athlete?.id}${i.status}${n}`}
                    href={`/player/${game.league}/${i.athlete?.id}`}
                    photo={headshot(game.league, i.athlete?.id, 80)}
                    name={i.athlete?.displayName}
                    meta={[i.athlete?.position?.abbreviation, injuryText(i) || i.type?.description].filter(Boolean).join(', ')}
                    right={
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text strong color={injuryTone(i.status)}>
                          {i.status}
                        </Text>
                        {i.details?.returnDate ? <Muted size={sizes.small}>Back {day(i.details.returnDate)}</Muted> : null}
                      </View>
                    }
                  />
                ))}
              </Rows>
            </View>
          )
        })}
      </View>
    </Section>
  )
}
