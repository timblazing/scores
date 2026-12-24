import { tune } from './pair'
import type { Sky } from './sky'

/** The sky when there is nobody to colour it. */
export const QUIET = '#3d3d45'

/** More bands than this and none of them reads as a team. */
const MOST = 6

/** One still band per team, side by side: a team or player page, or the teams you follow. */
export function teamsSky(colors: string[]): Sky {
  const shown = (colors.length ? colors.slice(0, MOST) : [QUIET]).map(tune)
  return { colors: shown, stops: shown.slice(1).map((_, i) => (i + 1) / shown.length), live: false }
}
