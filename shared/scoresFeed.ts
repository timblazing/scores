import type { Game, LeagueId, Side } from './espn'
import { ymd } from './format'

/** A followed team. Each client stores the list itself (localStorage on the web, SQLite on iOS). */
export interface Favorite {
  league: LeagueId
  id: string
  abbr: string
  name: string
}

const key = (g: Game) => `${g.league}:${g.id}`
const day = (g: Game) => ymd(new Date(g.date))
const priority = { in: 0, pre: 1, post: 2 }
/** Live, then upcoming, then final; earliest first within each. */
export const byState = (a: Game, b: Game) => priority[a.state] - priority[b.state] || a.date.localeCompare(b.date)
const matches = (g: Game, t: Favorite) => g.league === t.league && (g.home.id === t.id || g.away.id === t.id)
export const follows = (g: Game, side: Side, teams: Favorite[]) => teams.some((t) => t.league === g.league && t.id === side.id)

/** Either side at least this likely to win is a blowout. */
const BLOWOUT = 0.9

/** Only ESPN's live number counts: a heavy favourite before kickoff can still be in a close game. */
const isBlowout = (g: Game) => g.homeWin != null && Math.max(g.homeWin, 1 - g.homeWin) >= BLOWOUT

/** Minutes in a quarter, then real minutes a whole game's play and its halftime take. */
const LENGTH: Record<LeagueId, { quarter: number; play: number; half: number }> = {
  nfl: { quarter: 15, play: 180, half: 13 },
  cfb: { quarter: 15, play: 190, half: 20 },
  nba: { quarter: 12, play: 125, half: 15 },
}
/** An overtime has no known end, so it counts for at least this much. */
const OVERTIME = 10

/** About how many real minutes a live game has left, so games of different sports compare. */
export function minutesLeft(g: Game): number {
  const { quarter, play, half } = LENGTH[g.league]
  // "4:21", or "32.4" in an NBA quarter's last minute.
  const [a, b] = g.clock.split(':').map(Number)
  const clock = (b == null ? a / 60 : a + b / 60) || 0
  const perMinute = play / (4 * quarter)
  if (g.period > 4) return OVERTIME + clock * perMinute
  const period = Math.max(g.period, 1)
  const breakAhead = period <= 2 ? half : 0
  return (clock + (4 - period) * quarter) * perMinute + breakAhead
}

export const gameKey = key

/**
 * The game on the scoreboard (`DESIGN.md`, "The top spot"): a followed team's live game, or none. With several,
 * blowouts step aside, then the one ending soonest leads. `shown` (a `gameKey`) keeps its place until it ends or
 * becomes a blowout, so the page doesn't jump between games.
 */
export function topGame(games: Game[], teams: Favorite[], shown?: string): Game | undefined {
  const live = games.filter((g) => g.state === 'in' && teams.some((t) => matches(g, t)))
  const close = live.filter((g) => !isBlowout(g))
  const pool = close.length ? close : live
  return pool.find((g) => key(g) === shown) ?? pool.sort((a, b) => minutesLeft(a) - minutesLeft(b) || a.date.localeCompare(b.date))[0]
}

const shownOn = new Map<string, string>()

/** `topGame` for a page, remembering which game it last showed there. */
export function stickyTopGame(page: string, games: Game[], teams: Favorite[]): Game | undefined {
  const top = topGame(games, teams, shownOn.get(page))
  if (top) shownOn.set(page, key(top))
  return top
}

/** Today's games, plus the next day's once today's are all final. */
function slate(games: Game[], today: string) {
  const current = games.filter((g) => g.state === 'in' || day(g) === today)
  const upcoming = games.filter((g) => g.state === 'pre' && day(g) > today).sort(byState)
  const next = current.every((g) => g.state === 'post') ? upcoming.filter((g) => day(g) === day(upcoming[0])) : []
  return [...current, ...next].sort(byState)
}

const HOME_ORDER: LeagueId[] = ['nfl', 'nba', 'cfb']

/** Leagues in the order Home lists them, whatever is live. */
export const homeOrder = (leagues: LeagueId[]) => HOME_ORDER.filter((l) => leagues.includes(l))

/**
 * Following: one game per followed team, which is the live one, else today's result, else the next scheduled.
 * A team with none is left out. The leagues' lists hold the other games. Scoreboards override schedule copies so
 * live scores always win.
 */
export function buildScoresFeed(board: Game[], schedules: Game[], teams: Favorite[], leagues: LeagueId[], today: string) {
  const all = new Map(schedules.map((g) => [key(g), g]))
  for (const g of board) all.set(key(g), g)
  const games = [...all.values()]
  const followed = new Map<string, Game>()
  for (const team of teams) {
    const own = games.filter((g) => matches(g, team)).sort(byState)
    const game = own.find((g) => g.state === 'in') ?? own.find((g) => g.state === 'post' && day(g) === today) ?? own.find((g) => g.state === 'pre' && day(g) >= today)
    if (game) followed.set(key(game), game)
  }
  const groups = homeOrder(leagues)
    .map((league) => ({ league, games: slate(games.filter((g) => g.league === league && !followed.has(key(g))), today) }))
    .filter((g) => g.games.length)
  return { following: [...followed.values()].sort(byState), groups }
}

/**
 * How often one day's scoreboard refreshes. Any live game: every 15 s. Otherwise past days stop once every
 * game is final, today refreshes every minute and future days every five minutes.
 */
export function dayRefetchMs(date: string, today: string, games: Game[] | undefined): number | false {
  if (games?.some((g) => g.state === 'in')) return 15_000
  if (date < today) return games?.every((g) => g.state === 'post') ? false : 60_000
  return date === today ? 60_000 : 5 * 60_000
}

/** How long a day's scoreboard counts as fresh: finished days for an hour, today briefly, future days five minutes. */
export function dayStaleMs(date: string, today: string): number {
  if (date < today) return 60 * 60_000
  return date === today ? 0 : 5 * 60_000
}
