import { Link } from 'expo-router'
import { createContext, useContext } from 'react'
import { Pressable, View } from 'react-native'
import { Display, Headshot, Logo, Muted, Text } from '@/components/ui'
import { hasLost, type Game } from '@/lib/espn'
import { sideIn } from '@/lib/fantasyMatchup'
import type { PlayerValue } from '@/lib/rosteraudit'
import { isDefense, type FantasyPlayer } from '@/lib/sleeper'
import type { Slot } from '@/lib/useFantasy'
import { colors, positions, ruled, sizes } from '@/theme'

const shortName = (p?: FantasyPlayer) => {
  if (!p) return ''
  if (p.position === 'DEF') return p.name.replace(' D/ST', '')
  const [first, ...rest] = p.name.split(' ')
  return rest.length ? `${first[0]}. ${rest.join(' ')}` : first
}

/** "Sun 1:00": lineups are only ever a week long, and no kickoff needs its am or pm said. */
export const kickoff = (iso: string) => {
  const d = new Date(iso)
  return `${d.toLocaleDateString(undefined, { weekday: 'short' })} ${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`
}

/** "DET Mon 7:15", "DAL 4th 6:12", "GB Won 24–20". */
function gameLine(team: string | null | undefined, game?: Game) {
  if (!team) return ''
  if (!game) return `${team} Bye`
  if (game.state === 'pre') return `${team} ${kickoff(game.date)}`
  if (game.state === 'in') return `${team} ${game.shortDetail.replace(/^(.+) - (.+)$/, '$2 $1')}`
  const us = sideIn(game, team)
  const them = us === game.home ? game.away : game.home
  return `${team} ${hasLost(game, us) ? 'Lost' : hasLost(game, them) ? 'Won' : 'Tied'} ${us.score}–${them.score}`
}

interface LineupExtras {
  /** League id, passed on to the player page. */
  league?: string
  /** RosterAudit values. May be missing; rows then leave out the trend arrow. */
  values?: Map<string, PlayerValue>
}
const Extras = createContext<LineupExtras>({})
export const LineupExtrasProvider = Extras.Provider

/** Week-over-week value moves smaller than this aren't worth an arrow. */
const TREND_MIN = 150

/** Whether any of these slots shows a trend arrow. */
export const hasTrends = (slots: Slot[], values?: Map<string, PlayerValue>) => slots.some((s) => Math.abs(values?.get(s.id)?.trend7d ?? 0) >= TREND_MIN)

function PlayerPhoto({ id, player }: { id: string; player?: FantasyPlayer }) {
  if (player?.position === 'DEF' || isDefense(id)) return <Logo src={`https://sleepercdn.com/images/team_logos/nfl/${id.toLowerCase()}.png`} size={30} style={{ marginHorizontal: 3 }} />
  return <Headshot src={`https://sleepercdn.com/content/nfl/players/thumb/${id}.jpg`} width={36} height={30} />
}

const hasStarted = (slot: Slot) => (!!slot.game && slot.game.state !== 'pre') || slot.points > 0
/** Points for a slot once its game has started, otherwise null. */
const scored = (slot?: Slot) => (slot && slot.id !== '0' && hasStarted(slot) ? slot.points : null)

/** One side of a lineup row: photo, name and game, then points over projection. Tapping opens the player. */
function PlayerCell({ slot, player, right, trailing }: { slot?: Slot; player?: FantasyPlayer; right?: boolean; trailing?: boolean }) {
  const { league, values } = useContext(Extras)
  if (!slot || slot.id === '0')
    return (
      <View style={{ flex: 1, alignItems: right ? 'flex-end' : 'flex-start' }}>
        <Muted size={sizes.caption}>{slot ? 'Empty' : ''}</Muted>
      </View>
    )
  const trend = values?.get(slot.id)?.trend7d ?? 0
  const injury = player?.injury
  // Until they play, an injury matters: someone sure to miss says so, and anyone else gets a letter after their game.
  const hurt = injury && !hasStarted(slot) ? injury : undefined
  const maybe = hurt && /^(questionable|doubtful|probable)$/i.test(hurt)
  return (
    <Link href={`/fplayer/${slot.id}?league=${league ?? ''}`} asChild>
      <Pressable style={{ flex: 1 }}>
        <View style={{ flexDirection: right ? 'row-reverse' : 'row', alignItems: 'center', gap: 6, opacity: trailing ? 0.62 : 1 }}>
          <PlayerPhoto id={slot.id} player={player} />
          <View style={{ flex: 1, gap: 3, alignItems: right ? 'flex-end' : 'flex-start' }}>
            <Display numberOfLines={1} size={sizes.period}>
              {shortName(player)}
              {Math.abs(trend) >= TREND_MIN ? <Text size={sizes.micro} color={trend > 0 ? colors.good : colors.bad}>{trend > 0 ? ' ▲' : ' ▼'}</Text> : null}
            </Display>
            <Text numberOfLines={1} size={sizes.caption} color={hurt && !maybe ? colors.bad : colors.mute}>
              {hurt && !maybe ? `${player?.team ?? ''} ${hurt}` : gameLine(player?.team, slot.game)}
              {maybe ? (
                <Text size={sizes.caption} color={colors.warn} accessibilityLabel={hurt}>
                  {` ${hurt[0].toUpperCase()}`}
                </Text>
              ) : null}
            </Text>
          </View>
          <View style={{ alignItems: right ? 'flex-start' : 'flex-end', gap: 3 }}>
            <Display>{hasStarted(slot) ? slot.points.toFixed(1) : '–'}</Display>
            <Muted size={sizes.caption}>{slot.projection != null ? slot.projection.toFixed(1) : '–'}</Muted>
          </View>
        </View>
      </Pressable>
    </Link>
  )
}

/** Two players in the same slot. The lower score is dimmed once either has points. */
export function LineupRow({ label, a, b, players }: { label: string; a?: Slot; b?: Slot; players: Map<string, FantasyPlayer> }) {
  const pa = scored(a)
  const pb = scored(b)
  const decided = (pa != null || pb != null) && pa !== pb
  const aTrails = decided && (pa ?? 0) < (pb ?? 0)
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', height: 58 }, ruled]}>
      <PlayerCell slot={a} player={a && players.get(a.id)} trailing={pa != null && aTrails} />
      <Display size={sizes.period} color={positions[label] ?? colors.ink} style={{ width: 34, textAlign: 'center' }}>
        {label}
      </Display>
      <PlayerCell slot={b} player={b && players.get(b.id)} right trailing={pb != null && decided && !aTrails} />
    </View>
  )
}
