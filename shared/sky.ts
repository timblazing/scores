import { awayChance, hasLost, type Game } from './espn'
import { dusk, pair } from './pair'
import { follows, type Favorite } from './scoresFeed'

/** A game's two team colours, the same in its sky, win-chance chart and drives. */
export function gameColors(game: Game, teams: Favorite[]) {
  const awayOnly = follows(game, game.away, teams) && !follows(game, game.home, teams)
  return pair(game.away, game.home, awayOnly ? 'away' : 'home')
}

export interface Sky {
  /** Left to right. */
  colors: string[]
  /** Where each colour but the last ends, 0 to 1. */
  stops: number[]
  /** Only a live sky moves. */
  live: boolean
}

/** Before a game: both colours, darkened. Live: full colour. Final: the winner's, or both after a tie. */
export function gameSky(game: Game, teams: Favorite[]): Sky {
  const { away, home } = gameColors(game, teams)
  if (game.state === 'post') {
    if (hasLost(game, game.away)) return { colors: [home], stops: [], live: false }
    if (hasLost(game, game.home)) return { colors: [away], stops: [], live: false }
    return { colors: [away, home], stops: [0.5], live: false }
  }
  const live = game.state === 'in'
  return { colors: live ? [away, home] : [dusk(away), dusk(home)], stops: [awayChance(game) ?? 0.5], live }
}
