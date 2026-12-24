import type { Game } from './espn'
import { dusk, pair, tune } from './pair'
import type { Sky } from './sky'
import type { FantasyPlayer } from './sleeper'
import { teamsSky } from './teamSky'
import type { MatchupScore } from './useFantasy'

/** Normal CDF of the projected margin; a rough estimate with 28% team variance, as in sleeper-fantasy-dashboard. */
function winProbability(a: number, b: number) {
  const sd = Math.max(12, 0.28 * Math.hypot(a, b))
  const x = (a - b) / sd / Math.SQRT2
  const t = 1 / (1 + 0.3275911 * Math.abs(x))
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)
  const p = (1 + Math.sign(x) * erf) / 2
  return Math.round(Math.min(0.99, Math.max(0.01, p)) * 100)
}

/** Whether every starter's game is over, on both sides. */
export const isFinal = (a: MatchupScore, b?: MatchupScore) => a.done && (b?.done ?? true)

/** The first side's chance to win, in percent. Once the week is final there is none. */
export const winChance = (a: MatchupScore, b?: MatchupScore) => (isFinal(a, b) || a.projected == null || b?.projected == null ? undefined : winProbability(a.projected, b.projected))

/** A player's own side of their game. Sleeper and ESPN spell Washington differently. */
export function sideIn(game: Game, team?: string | null) {
  const abbr = team === 'WAS' ? 'WSH' : team
  return game.home.abbr === abbr ? game.home : game.away
}

/** The NFL team of a side's best projected starter. Someone on a bye has no game to take it from. */
function topTeam(score: MatchupScore | undefined, players?: Map<string, FantasyPlayer>) {
  const top = score?.starters.filter((s) => s.game).sort((x, y) => (y.projection ?? y.points) - (x.projection ?? x.points))[0]
  return top?.game && sideIn(top.game, players?.get(top.id)?.team)
}

const total = (s: MatchupScore) => s.starters.reduce((sum, x) => sum + x.points, 0)

/** Each side wears its best starter's team and they meet at the win chance: dark before kickoff, the winner's alone at the end. */
export function matchupSky(a?: MatchupScore, b?: MatchupScore, players?: Map<string, FantasyPlayer>): Sky {
  const mine = topTeam(a, players)
  const theirs = topTeam(b, players)
  if (!a || !mine) return teamsSky([])
  if (!b || !theirs) return { colors: [tune(mine.color)], stops: [], live: false }
  const { away, home } = pair(mine, theirs, 'away')
  if (isFinal(a, b) && total(a) !== total(b)) return { colors: [total(a) > total(b) ? away : home], stops: [], live: false }
  const started = [...a.starters, ...b.starters].some((s) => s.game && s.game.state !== 'pre')
  return { colors: started ? [away, home] : [dusk(away), dusk(home)], stops: [(winChance(a, b) ?? 50) / 100], live: started }
}
