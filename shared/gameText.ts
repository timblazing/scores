import { isHalftime, type Game } from './espn'
import { addDays, dayDate, fromYmd, time, todayYmd, ymd } from './format'

/** What the white block of a live game says: "1st 4:21", "Half", "End 1st", "OT 2:05" or "Delay". */
export function liveStatus(g: Game) {
  const text = g.shortDetail
  if (/delay/i.test(text)) return 'Delay'
  if (/suspended/i.test(text)) return 'Paused'
  if (isHalftime(g)) return 'Half'
  const [clock, period] = text.split(' - ')
  // College overtime has no clock.
  if (period) return /^0?0:00$/.test(clock) && /OT/i.test(period) ? period : `${period} ${clock}`
  return text.replace(/^end of (the )?/i, 'End ')
}

/** A game's first listed channel. */
const channel = (g: Game) => g.broadcast?.split(',')[0]

const offSchedule = (g: Game) => /postponed|cancell?ed|delayed|suspended/i.test(g.detail)

/** Start time before a game, or why there isn't one. */
function startTime(g: Game) {
  if (offSchedule(g)) return g.shortDetail
  return g.timeTBD ? 'TBD' : time(g.date)
}

/** "Mon", or "Mon, Jan 4" once a weekday alone would be unclear. */
function dayName(g: Game, long?: boolean) {
  const date = new Date(g.date)
  const today = fromYmd(todayYmd())
  if (ymd(date) === ymd(today)) return 'Today'
  if (ymd(date) === ymd(addDays(today, 1))) return 'Tomorrow'
  return long || ymd(date) > ymd(addDays(today, 6)) ? dayDate(date) : date.toLocaleDateString(undefined, { weekday: 'short' })
}

export interface RowStatus {
  status: string
  meta?: string
  /** How the status looks: a white block, white text, or grey for a game still to come. */
  look: 'live' | 'plain' | 'quiet'
}

/**
 * What a list says about a game: live clock, start time or "Final", with the channel under it.
 * `dated` puts the day over a start time that isn't today's.
 */
export function rowStatus(g: Game, dated?: boolean): RowStatus {
  if (g.state === 'in') return { status: liveStatus(g), meta: channel(g), look: 'live' }
  if (g.state === 'post') return { status: g.shortDetail, meta: channel(g), look: 'plain' }
  if (offSchedule(g)) return { status: startTime(g), meta: channel(g), look: 'plain' }
  const day = dayName(g)
  if (!dated || day === 'Today') return { status: startTime(g), meta: channel(g), look: 'quiet' }
  return { status: day, meta: startTime(g), look: 'quiet' }
}

/** What the scoreboard says about its game: the status, then the down or the day, and the channel. */
export function topStatus(g: Game, long?: boolean): { status: string; detail?: string; channel?: string } {
  if (g.state === 'in') return { status: liveStatus(g), detail: downAndSpot(g), channel: channel(g) }
  if (g.state === 'post') return { status: g.shortDetail, detail: dayName(g, true), channel: channel(g) }
  return { status: startTime(g), detail: dayName(g, long), channel: channel(g) }
}

function downAndSpot(g: Game) {
  const { downDistance, spot } = g.situation ?? {}
  return downDistance && spot && !downDistance.includes(' at ') ? `${downDistance} at ${spot}` : downDistance
}

/** "concussion", "knee, sprain": ESPN's injury in lower case, each word once. */
export const injuryText = (injury: { details?: { type?: string; detail?: string } }) =>
  [...new Set([injury.details?.type, injury.details?.detail].filter((d) => d && d !== 'Not Specified').map((d) => d!.toLowerCase()))].join(', ')

/** A team's leader in a stat: the number, who has it, and the rest of the line ("10/17, 2 TD, 2 INT") when there's more to say. */
export function leaderText(l: any): { value: string; name: string; position?: string; line?: string } {
  const { position, shortName, displayName } = l.athlete ?? {}
  // Without a main stat ESPN's display value is the whole line already.
  const value = String(l.mainStat?.value ?? l.displayValue ?? '')
  // A long line breaks after a comma, never between a number and its unit.
  const line = l.mainStat ? String(l.summary ?? '').trim().replace(/([^,]) /g, '$1\u00a0') : ''
  const abbr = position?.abbreviation
  return { value, name: shortName ?? displayName ?? '', position: /[a-z]/i.test(abbr ?? '') ? abbr : undefined, line: line && line !== value ? line : undefined }
}
