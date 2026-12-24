import type { Game } from './espn'
import { addDays, clockTime, dayDate, fromYmd, todayYmd, ymd } from './format'

/** Live: "6:50 - 2nd" split in two. "Halftime" and "End of 1st" have no clock, so they stand alone. */
const liveParts = (g: Game) => g.shortDetail.split(' - ') as [string, string?]

/** A game's first listed channel. */
const channel = (g: Game) => g.broadcast?.split(',')[0]

const offSchedule = (g: Game) => /postponed|cancell?ed|delayed|suspended/i.test(g.detail)

/** Start time before a game, or why there isn't one. */
function startTime(g: Game) {
  if (offSchedule(g)) return g.shortDetail
  return g.timeTBD ? 'TBD' : clockTime(g.date)
}

/** "Mon", or "Mon, Jan 4" once a weekday alone would be unclear. */
function dayName(g: Game, long?: boolean) {
  const date = new Date(g.date)
  if (ymd(date) === todayYmd()) return 'Today'
  return long || ymd(date) > ymd(addDays(fromYmd(todayYmd()), 6)) ? dayDate(date) : date.toLocaleDateString(undefined, { weekday: 'short' })
}

const joined = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(', ')

/**
 * What a list says about a game: the clock, start time or "Final", then the quarter or channel.
 * `dated` puts the day before a start time that isn't today's.
 */
export function rowStatus(g: Game, dated?: boolean): { status: string; meta?: string } {
  if (g.state === 'in') {
    const [clock, period] = liveParts(g)
    return { status: clock, meta: period ?? channel(g) }
  }
  if (g.state === 'post') return { status: g.shortDetail, meta: channel(g) }
  const day = dayName(g)
  if (!dated || day === 'Today' || offSchedule(g)) return { status: startTime(g), meta: channel(g) }
  // "Mon, Jan 4" and a time don't fit on one line.
  return day.includes(',') ? { status: day.split(', ')[1], meta: startTime(g) } : { status: `${day} ${startTime(g)}`, meta: channel(g) }
}

/** What the top of a page says about its game. */
export function topStatus(g: Game, long?: boolean): { status: string; meta?: string } {
  if (g.state === 'in') {
    const [clock, period] = liveParts(g)
    return { status: clock, meta: joined(period, downAndSpot(g)) || channel(g) }
  }
  if (g.state === 'post') return { status: g.shortDetail, meta: joined(dayName(g, true), channel(g)) }
  return { status: startTime(g), meta: joined(dayName(g, long), channel(g)) }
}

function downAndSpot(g: Game) {
  const { downDistance, spot } = g.situation ?? {}
  return downDistance && spot && !downDistance.includes(' at ') ? `${downDistance} at ${spot}` : downDistance
}
