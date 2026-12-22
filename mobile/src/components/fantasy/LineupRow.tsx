import { Link } from 'expo-router'
import { createContext, useContext } from 'react'
import { Pressable, View } from 'react-native'
import { Headshot, Muted, Text } from '@/components/ui'
import type { Game } from '@/lib/espn'
import type { PlayerValue } from '@/lib/rosteraudit'
import { isDefense, type FantasyPlayer } from '@/lib/sleeper'
import type { Slot } from '@/lib/useFantasy'
import { colors, positions } from '@/theme'

const shortName = (p?: FantasyPlayer) => {
  if (!p) return ''
  if (p.position === 'DEF') return p.name
  const [first, ...rest] = p.name.split(' ')
  return rest.length ? `${first[0]}. ${rest.join(' ')}` : first
}

/** "Sun 1p", "Mon 8:15p": short enough to sit beside the opponent in a narrow lineup cell. */
function kickoff(iso: string) {
  const d = new Date(iso)
  const h = d.getHours() % 12 || 12
  const m = d.getMinutes()
  return `${d.toLocaleDateString(undefined, { weekday: 'short' })} ${h}${m ? `:${String(m).padStart(2, '0')}` : ''}${d.getHours() < 12 ? 'a' : 'p'}`
}

function gameInfo(team: string | null | undefined, game?: Game): { text: string; live?: boolean } {
  if (!team) return { text: '' }
  if (!game) return { text: 'BYE' }
  const home = game.home.abbr === team || (team === 'WAS' && game.home.abbr === 'WSH')
  const opp = home ? `vs ${game.away.abbr}` : `@${game.home.abbr}`
  if (game.state === 'pre') return { text: `${opp} ${kickoff(game.date)}` }
  if (game.state === 'in') return { text: `${opp} ${game.shortDetail.replace(/ - /, ' ')}`, live: true }
  const us = home ? game.home : game.away
  const them = home ? game.away : game.home
  const result = Number(us.score) > Number(them.score) ? 'W' : Number(us.score) < Number(them.score) ? 'L' : 'T'
  return { text: `${opp} ${result} ${us.score}-${them.score}` }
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
export function useHasTrends(slots: Slot[]) {
  const { values } = useContext(Extras)
  return slots.some((s) => Math.abs(values?.get(s.id)?.trend7d ?? 0) >= TREND_MIN)
}

function PlayerPhoto({ id, player }: { id: string; player?: FantasyPlayer }) {
  const defense = player?.position === 'DEF' || isDefense(id)
  const src = defense ? `https://sleepercdn.com/images/team_logos/nfl/${id.toLowerCase()}.png` : `https://sleepercdn.com/content/nfl/players/thumb/${id}.jpg`
  return <Headshot src={src} size={28} logo={defense} />
}

/** "Q" for questionable, otherwise the first three letters: "OUT", "DOU". */
const injuryTag = (injury: string) => (injury.startsWith('Q') ? 'Q' : injury.slice(0, 3).toUpperCase())

/** Slot marker between the two players, colored by position like the Sleeper dashboard; flex and bench slots are outlined. */
function PositionBadge({ label }: { label: string }) {
  const tone = positions[label]
  return (
    <View style={{ minWidth: 34, paddingHorizontal: 4, paddingVertical: 3, borderRadius: 6, alignItems: 'center', backgroundColor: tone?.bg, borderWidth: tone ? 0 : 1, borderColor: colors.lineStrong }}>
      <Text style={{ fontSize: 10, fontWeight: '700', color: tone?.fg ?? colors.muted }}>{label}</Text>
    </View>
  )
}

const hasStarted = (slot: Slot) => (!!slot.game && slot.game.state !== 'pre') || slot.points > 0
/** Points for a slot once its game has started, otherwise null. */
const scored = (slot?: Slot) => (slot && slot.id !== '0' && hasStarted(slot) ? slot.points : null)

const cellStyle = { flex: 1, minHeight: 46, borderRadius: 10, borderCurve: 'continuous', backgroundColor: colors.raised, paddingHorizontal: 7, paddingVertical: 6, justifyContent: 'center', gap: 3 } as const

/** One side of a lineup row: photo, name, the player's game, and points over projection. Tapping opens the player. */
function PlayerCell({ slot, player, align, label, trailing }: { slot?: Slot; player?: FantasyPlayer; align: 'left' | 'right'; label: string; trailing?: boolean }) {
  const { league, values } = useContext(Extras)
  const right = align === 'right'
  if (!slot || slot.id === '0')
    return (
      <View style={[cellStyle, { alignItems: right ? 'flex-end' : 'flex-start' }]}>
        <Muted style={{ fontSize: 13, color: colors.faint }}>Empty</Muted>
      </View>
    )
  const info = gameInfo(player?.team, slot.game)
  const trend = values?.get(slot.id)?.trend7d ?? 0
  const started = hasStarted(slot)
  return (
    <Link href={`/fplayer/${slot.id}?league=${league ?? ''}` as never} asChild>
      <Pressable style={cellStyle}>
        <View style={{ flexDirection: right ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
          <PlayerPhoto id={slot.id} player={player} />
          <View style={{ flex: 1, alignItems: right ? 'flex-end' : 'flex-start' }}>
            <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '600' }}>
              {shortName(player)}
              {player?.injury ? <Text style={{ fontSize: 10, color: colors.bad }}> {injuryTag(player.injury)}</Text> : null}
              {Math.abs(trend) >= TREND_MIN ? <Text style={{ fontSize: 9, color: trend > 0 ? colors.win : colors.bad }}> {trend > 0 ? '▲' : '▼'}</Text> : null}
            </Text>
            <Text numberOfLines={1} style={{ fontSize: 11, color: info.live ? colors.live : colors.faint }}>
              {/* The slot label already names the position, except in flex and bench slots. */}
              {[player?.position !== label && player?.position, info.text].filter(Boolean).join(' · ')}
            </Text>
          </View>
          <View style={{ alignItems: right ? 'flex-start' : 'flex-end' }}>
            <Text tnum style={{ fontSize: 14, fontWeight: trailing ? '400' : '700', color: trailing ? colors.muted : started ? colors.fg : colors.faint }}>
              {started ? slot.points.toFixed(1) : '–'}
            </Text>
            <Text tnum style={{ fontSize: 11, color: colors.faint }}>{slot.projection != null ? slot.projection.toFixed(1) : '–'}</Text>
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
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <PlayerCell slot={a} player={a && players.get(a.id)} align="left" label={label} trailing={aTrails} />
      <View style={{ width: 38, alignItems: 'center' }}>
        <PositionBadge label={label} />
      </View>
      <PlayerCell slot={b} player={b && players.get(b.id)} align="right" label={label} trailing={decided && !aTrails} />
    </View>
  )
}
