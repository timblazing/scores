import type { ReactNode } from 'react'
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native'
import type { LeagueId, Side } from '@/lib/espn'
import { card, colors } from '@/theme'
import { Divider, Logo, Muted, Text } from '../ui'

type Any = any

export function periodLabel(league: LeagueId, p: number) {
  if (p <= 4) return ['1st', '2nd', '3rd', '4th'][p - 1]
  return league === 'nba' ? (p === 5 ? 'OT' : `${p - 4}OT`) : 'OT'
}

export const quarterName = (league: LeagueId, p: number) => (p <= 4 ? `${periodLabel(league, p)} Quarter` : periodLabel(league, p) === 'OT' ? 'Overtime' : periodLabel(league, p))

/** ESPN-style section: an uppercase heading over a hairline, then the content. */
export function Section({ title, sub, icon, action, children, style, divider = true }: { title: string; sub?: string; icon?: ReactNode; action?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle>; divider?: boolean }) {
  return (
    <View style={[card, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12 }}>
        {icon}
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 13, fontWeight: '800', letterSpacing: 0.4 }}>{title.toUpperCase()}</Text>
          {sub ? <Muted style={{ fontSize: 12, marginTop: 1 }}>{sub}</Muted> : null}
        </View>
        {action}
      </View>
      {divider && <Divider />}
      {children}
    </View>
  )
}

/** Small rounded label, e.g. "Last Play" or "In Progress". */
export function Chip({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'live' }) {
  return (
    <Text
      style={{
        fontSize: 11,
        fontWeight: '700',
        color: tone === 'live' ? colors.live : colors.fg,
        backgroundColor: tone === 'live' ? colors.liveSoft : colors.lineStrong,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
        overflow: 'hidden',
      }}
    >
      {children}
    </Text>
  )
}

/** Full-width text button at the bottom of a section ("Full Team Stats"). */
export function MoreLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <>
      <Divider />
      <Pressable onPress={onPress} style={({ pressed }) => ({ paddingVertical: 13, alignItems: 'center', opacity: pressed ? 0.6 : 1 })}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.live }}>{label}</Text>
      </Pressable>
    </>
  )
}

/** Logo beside the team's abbreviation, or its name with `full`. `right` puts the logo last. */
export const TeamTag = ({ side, size = 20, full, right }: { side: Side; size?: number; full?: boolean; right?: boolean }) => (
  <View style={{ flexDirection: right ? 'row-reverse' : 'row', alignItems: 'center', gap: 8 }}>
    <Logo src={side.logo} size={size} />
    <Text numberOfLines={1} style={{ fontWeight: '600', fontSize: 14, flexShrink: 1 }}>
      {full ? side.name : side.abbr}
    </Text>
  </View>
)

/** Small logo and full name over one team's half of a section. */
export const TeamHeading = ({ side }: { side: Side }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
    <Logo src={side.logo} size={18} />
    <Text style={{ fontSize: 13, fontWeight: '600' }}>{side.displayName}</Text>
  </View>
)

/** One team's entry in the per-team lists ESPN's summary is made of (leaders, box score, injuries…). */
export const entryFor = (list: Any[] | undefined, side: Side): Any => list?.find((t) => String(t.team?.id) === side.id)
