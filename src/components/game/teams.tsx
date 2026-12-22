import type { Side } from '@/lib/espn'
import { Logo } from '../ui'

type Any = any

/** One team's entry in a summary list that has an entry per team. */
export const forSide = (list: Any[] | undefined, side: Side): Any => list?.find((x) => String(x.team?.id) === side.id)

/** A team's name over its half of a card. */
export function TeamHeading({ side }: { side: Side }) {
  return (
    <div className="mb-1 flex items-center gap-2 text-[13px] font-semibold">
      <Logo src={side.logo} alt="" size={18} />
      {side.displayName}
    </div>
  )
}
