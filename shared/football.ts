// Where the ball is in a live football game, from ESPN's drives feed.
// Field positions are yards from the away team's goal line (0) to the home team's (100), so the away
// team always attacks to the right, the way ESPN draws its field.
import type { Game, Side } from './espn'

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

export interface LiveDrive {
  team: Side
  /** +1 when the team with the ball attacks to the right (away), −1 for the home team. */
  dir: 1 | -1
  description?: string
  down?: string
  spot?: string
  downDistance?: string
  ball?: number
  firstDown?: number
  start?: number
  plays: Any[]
  last?: Any
}

/** Where the ball is now, from the live drive's last play (ESPN's football summary has no top-level situation). */
export function liveDrive(raw: Any, game: Game): LiveDrive | undefined {
  if (game.state !== 'in' || !isFootball(game)) return undefined
  const cur = raw.drives?.current
  const plays: Any[] = cur?.plays ?? []
  const last = plays[plays.length - 1]
  const possId = game.situation?.possessionId ?? (cur?.team?.id ? String(cur.team.id) : undefined)
  const team = sideById(game, possId)
  if (!team) return undefined
  const dir = team === game.away ? 1 : -1
  if (!last) return { team, dir, plays }
  const end = last.end ?? {}
  const sameTeam = !end.team?.id || String(end.team.id) === team.id
  const ball = spotX(end.possessionText, game, end.yardLine)
  const down = sameTeam && end.down > 0 ? end.shortDownDistanceText : undefined
  const goal = /goal/i.test(down ?? '')
  const fd = ball != null && down && !goal && end.distance > 0 ? ball + dir * end.distance : undefined
  const sameDrive = String(cur?.team?.id) === team.id
  return {
    team,
    dir,
    description: sameDrive ? cur?.description : undefined,
    down,
    spot: end.possessionText,
    downDistance: sameTeam ? end.downDistanceText : undefined,
    ball,
    firstDown: fd != null && fd > 0 && fd < 100 ? fd : undefined,
    start: sameDrive ? spotX(cur?.start?.text, game, cur?.start?.yardLine) : undefined,
    plays: sameDrive ? plays : [],
    last,
  }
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
      const end = d === live ? (d.plays?.at(-1)?.end ?? d.start) : d.end
      const from = spotX(d.start?.text, game, d.start?.yardLine)
      const to = spotX(end?.possessionText ?? end?.text, game, end?.yardLine)
      if (!side || from == null || to == null) return []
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

/** "Micah Hudson" → "Hudson", "E.Medders" → "Medders". */
const surname = (name: string) => name.trim().replace(/^(\S+\s+|([A-Z]\.)+)(?=\S)/, '')

/** A scoring play in a few words: "Hudson 2 yd pass from Castellanos". Finished and live games word them differently. */
export function shortScore(text: string): string {
  const play = text.replace(/\s*\(.*$/, '').trim()
  const pass = play.match(/^(.+?) (\d+) yds?\.? pass from (.+)$/i)
  if (pass) return `${surname(pass[1])} ${pass[2]} yd pass from ${surname(pass[3])}`
  const livePass = play.match(/^(.+?) pass (?:complete )?to (.+?) for (\d+) yds?/i)
  if (livePass) return `${surname(livePass[2])} ${livePass[3]} yd pass from ${surname(livePass[1])}`
  const liveRun = play.match(/^(.+?) run for (\d+) yds?/i)
  if (liveRun) return `${surname(liveRun[1])} ${liveRun[2]} yd run`
  const other = play.match(/^(.+?) (\d+) yds?\.? (.+)$/i)
  if (other) return `${surname(other[1])} ${other[2]} yd ${other[3].replace(/^FG\b.*/, 'field goal').toLowerCase()}`
  return play
}
