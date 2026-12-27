// Where the ball is in a live football game, from ESPN's drives feed.
// Field positions are yards from the away team's goal line (0) to the home team's (100), so the away
// team always attacks to the right, the way ESPN draws its field.
import { isHalftime, type Game, type Side } from './espn'
import { isKickoff, isPlay } from './playText'

export { cleanPlay, isKickoff, isPlay, playText, shortScore, surname } from './playText'

type Any = any

export const isFootball = (game: Game) => game.league !== 'nba'

/** "ARIZ 47" → 47, "TTU 28" → 72, "50" → 50. Falls back to ESPN's yardLine (yards from the home goal line). */
export function spotX(text: string | undefined, game: Game, yardLine?: number): number | undefined {
  const m = text?.trim().match(/^([A-Z&.' ]+?)\s*(\d{1,2})$/i)
  if (m) {
    const n = Number(m[2])
    const abbr = m[1].trim().toUpperCase()
    if (!abbr || n === 50) return 50
    if (abbr === game.away.abbr.toUpperCase()) return n
    if (abbr === game.home.abbr.toUpperCase()) return 100 - n
  }
  if (text?.trim() === '50') return 50
  return typeof yardLine === 'number' && yardLine >= 0 && yardLine <= 100 ? 100 - yardLine : undefined
}

export const sideById = (game: Game, id?: string): Side | undefined => (id === game.home.id ? game.home : id === game.away.id ? game.away : undefined)

export interface DriveView {
  /** `now` is the drive being played. `last` is the one that ended, until the next begins. */
  kind: 'now' | 'last'
  team: Side
  /** +1 when the team with the ball attacks to the right (away), −1 for the home team. */
  dir: 1 | -1
  /** "2nd & Goal at UNC 4", or how the last drive ended: "Touchdown". */
  title: string
  /** "15 plays, 71 yards, 8:52". */
  summary?: string
  /** Where the drive began, where it is or ended, and the line to reach for a first down. */
  start?: number
  ball?: number
  firstDown?: number
  /** Where each play ended, between the two. */
  ticks: number[]
  /** Newest first, without timeouts. */
  plays: Any[]
}

const TOUCHDOWN = /^((rushing|passing) )?touchdown$/i

/** Where a finished drive ended. ESPN puts a touchdown at the spot of the extra point. */
function driveEnd(d: Any, side: Side, game: Game): number | undefined {
  if (d.result === 'TD' || TOUCHDOWN.test(d.displayResult ?? '')) return side === game.away ? 100 : 0
  return spotX(d.end?.possessionText ?? d.end?.text, game, d.end?.yardLine)
}

/** The drive to show on the field of a live game. None at halftime, before the first kickoff or without drives. */
export function driveView(raw: Any, game: Game): DriveView | undefined {
  if (game.state !== 'in' || !isFootball(game) || isHalftime(game)) return undefined
  const drives: Any[] = [...(raw.drives?.previous ?? []).filter((d: Any) => d.id !== raw.drives?.current?.id), raw.drives?.current].filter((d) => d?.plays?.some(isPlay))
  const drive = drives.at(-1)
  if (!drive) return undefined
  const plays: Any[] = drive.plays.filter(isPlay)
  const last = plays.at(-1)
  const spot = (at: Any) => spotX(at?.possessionText, game, at?.possessionText ? at.yardLine : undefined)
  const ended = !!drive.result || !!last.scoringPlay
  // A drive that is only its kickoff belongs to the kicking team until the next play.
  const teamId = !ended && last.end?.team?.id ? last.end.team.id : drive.team?.id
  const team = sideById(game, String(teamId))
  if (!team) return undefined
  const dir = team === game.away ? 1 : -1
  const snaps = plays.filter((p) => !isKickoff(p))
  const base = {
    team,
    dir,
    // College clocks can stand still for a whole drive.
    summary: snaps.length ? drive.description?.replace(/, 0:00$/, '') : undefined,
    plays: [...plays].reverse(),
  } as const
  const start = snaps.length ? (spot(snaps[0].start) ?? spotX(drive.start?.text, game, drive.start?.yardLine)) : undefined
  // A punt or turnover ends where the other team starts.
  const theirs = snaps.filter((p) => !p.end?.team?.id || String(p.end.team.id) === team.id)
  const ticks = (from?: number, to?: number) => [...new Set(theirs.flatMap((p) => spot(p.end) ?? []))].filter((x) => x !== from && x !== to)

  if (ended) {
    const result = drive.displayResult ?? drive.result
    const ball = drive.result ? driveEnd(drive, team, game) : last.scoringPlay && TOUCHDOWN.test(last.type?.text ?? '') ? (dir > 0 ? 100 : 0) : spot(last.start)
    return { ...base, kind: 'last', title: sentence(result ?? last.type?.text ?? 'Score'), start, ball, ticks: ticks(start, ball) }
  }
  const end = [...plays].reverse().find((p) => p.end?.possessionText)?.end ?? {}
  const ball = spot(end)
  const toGo = /goal/i.test(end.shortDownDistanceText ?? '') || !(end.down > 0) ? undefined : end.distance
  const firstDown = ball != null && toGo > 0 ? ball + dir * toGo : undefined
  return {
    ...base,
    kind: 'now',
    title: end.downDistanceText ?? sentence(last.type?.text ?? ''),
    start: start ?? ball,
    ball,
    firstDown: firstDown != null && firstDown > 0 && firstDown < 100 ? firstDown : undefined,
    ticks: ticks(start, ball),
  }
}

/** The down for a small space: "2nd & 10, JMU 25". Only while a drive is being played. */
export function shortDown(drive: DriveView | undefined): string | undefined {
  return drive?.kind === 'now' && /^\d\w\w & /.test(drive.title) ? drive.title.replace(' at ', ', ') : undefined
}

export interface DriveBar {
  id: string
  side: Side
  /** Yards from the away goal line. */
  from: number
  to: number
  period: number
  clock: string
  /** "Punt", or "Now" for the live drive. */
  result: string
  scored: boolean
  live: boolean
}

/** ESPN's title case in sentence case, keeping abbreviations: "End Of Half" → "End of half". */
export const sentence = (text: string) => text.replace(/(\s)([A-Z])(?=[a-z])/g, (_, space, letter) => space + letter.toLowerCase())

/** Every drive with a place on the field, newest first. ESPN can list the live drive twice. */
export function driveBars(raw: Any, game: Game): DriveBar[] {
  const { previous = [], current } = raw.drives ?? {}
  const latest = game.state === 'in' ? current : undefined
  // At halftime ESPN still calls the last drive current, with its result.
  const live = latest?.result ? undefined : latest
  const drives: Any[] = [...previous.filter((d: Any) => d.id !== latest?.id), ...(latest ? [latest] : [])]
  return drives
    .flatMap((d): DriveBar[] => {
      const side = sideById(game, String(d.team?.id))
      const from = spotX(d.start?.text, game, d.start?.yardLine)
      // Until its first play, a drive is only a kickoff, under the kicking team's name.
      if (!side || (d === live && d.plays?.every((p: Any) => isKickoff(p) || !isPlay(p)))) return []
      const now = d === live ? (d.plays?.findLast((p: Any) => p.end?.possessionText)?.end ?? d.start) : undefined
      const to = now ? spotX(now.possessionText ?? now.text, game, now.yardLine) : driveEnd(d, side, game)
      if (from == null || to == null) return []
      return [
        {
          id: String(d.id),
          side,
          from,
          to,
          period: d.start?.period?.number ?? 0,
          clock: d.start?.clock?.displayValue ?? d.plays?.map((p: Any) => p.clock?.displayValue).find((c?: string) => c && c !== '0:00') ?? '',
          result: d === live ? 'Now' : sentence(d.displayResult ?? d.result ?? ''),
          scored: !!d.isScore,
          live: d === live,
        },
      ]
    })
    .reverse()
}
