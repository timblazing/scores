import { awayChance, type Game, type LeagueId, type Side } from './espn'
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

/** How far a game is from even, 0 to 0.5. Unknown counts as one-sided. */
const lopsided = (g: Game) => Math.abs((awayChance(g) ?? 0) - 0.5)
const byCloseness = (a: Game, b: Game) => lopsided(a) - lopsided(b) || a.date.localeCompare(b.date)

/** The game at the top of Home or a sport (`DESIGN.md`, "The top spot"). `today` is a local YYYYMMDD. */
export function topGame(games: Game[], teams: Favorite[], today: string): Game | undefined {
  const followed = games.filter((g) => teams.some((t) => matches(g, t)))
  const live = (list: Game[]) => list.filter((g) => g.state === 'in').sort(byCloseness)[0]
  const upcoming = games.filter((g) => g.state === 'pre').sort((a, b) => a.date.localeCompare(b.date))
  // Postponed and cancelled games are also "post".
  const finals = games.filter((g) => g.state === 'post' && /^final/i.test(g.detail)).sort((a, b) => b.date.localeCompare(a.date))
  return (
    live(followed) ??
    followed.filter((g) => g.state === 'pre' && day(g) === today).sort(byCloseness)[0] ??
    live(games) ??
    upcoming[0] ??
    finals[0]
  )
}

/** Today's games, plus the next day's once today's are all final. */
function slate(games: Game[], today: string) {
  const current = games.filter((g) => g.state === 'in' || day(g) === today)
  const upcoming = games.filter((g) => g.state === 'pre' && day(g) > today).sort(byState)
  const next = current.every((g) => g.state === 'post') ? upcoming.filter((g) => day(g) === day(upcoming[0])) : []
  return [...current, ...next].sort(byState)
}

/** Scoreboards override schedule copies so live scores always win. */
export function buildScoresFeed(board: Game[], schedules: Game[], teams: Favorite[], leagues: LeagueId[], today: string) {
  const all = new Map(schedules.map((g) => [key(g), g]))
  for (const g of board) all.set(key(g), g)
  const games = [...all.values()]
  const followed = new Map<string, Game>()
  const unscheduled: Favorite[] = []
  for (const team of teams) {
    const teamGames = games.filter((g) => matches(g, team))
    const current = teamGames.filter((g) => g.state === 'in' || day(g) === today)
    for (const g of current) followed.set(key(g), g)
    // Retain today's result, with the next matchup ready below it.
    if (!current.some((g) => g.state === 'in' || g.state === 'pre')) {
      const next = teamGames.filter((g) => g.state === 'pre' && day(g) >= today).sort(byState)[0]
      if (next) followed.set(key(next), next)
      else unscheduled.push(team)
    }
  }
  const following = [...followed.values()].sort(byState)
  // Each group's first game is its most current, so sorting by it puts live leagues first.
  const groups = leagues
    .map((league) => ({ league, games: slate(games.filter((g) => g.league === league), today) }))
    .filter((g) => g.games.length)
    .sort((a, b) => byState(a.games[0], b.games[0]))
  return { following, groups, unscheduled }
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
