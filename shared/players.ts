import { sentence } from './football'

type Any = any

/** "Yards Per Rush Attempt" and the like, short enough to sit four across on a phone. */
const SHORT: Record<string, string> = {
  rushingAttempts: 'Carries',
  rushingYards: 'Rushing yards',
  rushingTouchdowns: 'Rushing TDs',
  yardsPerRushAttempt: 'Yards a carry',
  receivingYards: 'Receiving yards',
  receivingTouchdowns: 'Receiving TDs',
  yardsPerReception: 'Yards a catch',
  passingYards: 'Passing yards',
  passingTouchdowns: 'Passing TDs',
  avgPoints: 'Points',
  avgRebounds: 'Rebounds',
  avgAssists: 'Assists',
  fieldGoalPct: 'Field goal %',
}

/** A rank past this says little. */
const RANKED = 50

/** The big numbers at the top of a player's page, with their rank. */
export const seasonStats = (stats: Any[]): { value: string; label: string }[] =>
  stats
    .slice(0, 4)
    // Yards and scores come before how often they carried it.
    .sort((a, b) => Number(a.name === 'rushingAttempts') - Number(b.name === 'rushingAttempts'))
    .map((s) => ({ value: s.displayValue, label: [SHORT[s.name] ?? sentence(s.shortDisplayName ?? s.displayName), s.rank && s.rank <= RANKED && s.rankDisplayValue].filter(Boolean).join(', ') }))

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const GROUPS: Record<string, string> = {
  offense: 'Offense',
  defense: 'Defense',
  specialTeam: 'Special teams',
  injuredReserveOrOut: 'Injured reserve or out',
  practiceSquad: 'Practice squad',
}

/** ESPN's roster group in words. One we don't know yet is split up: "somethingNew" → "Something new". */
export const rosterGroup = (key: string) => GROUPS[key] ?? capital(key.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase())

/** A player's second line in a roster: "#77, offensive tackle, 6' 6", 330 lbs". */
export const rosterMeta = (a: Any) => capital([a.jersey && `#${a.jersey}`, a.position?.displayName?.toLowerCase(), a.displayHeight, a.displayWeight].filter(Boolean).join(', '))

/** ESPN puts the winner first ("39-35"). This puts the team the row is about first, like its schedule: "L 35–39". */
export function ownResult(e: { gameResult?: string; score?: string }) {
  const [score, extra] = (e.score ?? '').split(' ')
  const [won, lost] = score.split('-')
  const own = e.gameResult === 'L' && lost ? `${lost}–${won}` : score.replace('-', '–')
  return [e.gameResult, own, extra].filter(Boolean).join(' ')
}

const HEADS: Record<string, string> = { LONG: 'LNG', 'In 20': 'IN20' }

/** A stat column's heading, always short capitals. */
export const statHead = (label: string) => HEADS[label] ?? label
