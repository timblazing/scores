import type { Side } from '@/lib/espn'
import { Logo } from '../ui'

type Any = any

/** One team's entry in a summary list that has an entry per team. */
export const forSide = (list: Any[] | undefined, side: Side): Any => list?.find((x) => String(x.team?.id) === side.id)

/** A team's name over its half of a section. */
export const TeamHeading = ({ side }: { side: Side }) => (
  <h3 className="flex items-center gap-2.5 border-b border-line py-2.5">
    <Logo src={side.logo} />
    <span className="display text-row">{side.name}</span>
  </h3>
)
