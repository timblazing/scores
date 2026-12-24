import { View } from 'react-native'
import type { Side } from '@/lib/espn'
import { ruled } from '@/theme'
import { Display, Logo } from '../ui'

type Any = any

export function periodLabel(p: number) {
  if (p <= 4) return ['1st', '2nd', '3rd', '4th'][p - 1]
  return p > 5 ? `${p - 4}OT` : 'OT'
}

/** One team's entry in the per-team lists ESPN's summary is made of (leaders, box score, injuries…). */
export const forSide = (list: Any[] | undefined, side: Side): Any => list?.find((t) => String(t.team?.id) === side.id)

/** A team's name over its half of a section. */
export const TeamHeading = ({ side }: { side: Side }) => (
  <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }, ruled]}>
    <Logo src={side.logo} />
    <Display>{side.name}</Display>
  </View>
)
