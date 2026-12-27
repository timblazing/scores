// Basketball's shots and plays from ESPN's feed.
import type { Game, Side } from './espn'
import { surname } from './playText'

type Any = any

export const COURT = { width: 94, height: 50 }
const HOOP = 5.25

export interface Shot {
  id: string
  side: Side
  /** Feet from the left baseline and the far sideline. The away team shoots at the left hoop, the home team at the right. */
  x: number
  y: number
  made: boolean
}

/**
 * Every shot with a place on the court, oldest first. ESPN measures from the shooting team's hoop: x across the
 * baseline (0 to 50, the hoop at 25) and y out from the hoop, so a corner three can be behind it. Free throws and
 * plays without a place get huge negative numbers. Above 25 is the shooter's right, facing the hoop (checked against
 * corner threes described in game recaps).
 */
export function shots(raw: Any, game: Game): Shot[] {
  return (raw.plays ?? []).flatMap((p: Any): Shot[] => {
    const { x, y } = p.coordinate ?? {}
    const side = [game.away, game.home].find((s) => s.id === String(p.team?.id))
    if (!p.shootingPlay || !side || /free throw/i.test(`${p.type?.text} ${p.text}`)) return []
    if (typeof x !== 'number' || typeof y !== 'number' || x < 0 || x > COURT.height || y < -HOOP || y > COURT.width - HOOP) return []
    const out = HOOP + y
    return [{ id: String(p.id), side, x: side === game.away ? out : COURT.width - out, y: side === game.away ? COURT.height - x : x, made: !!p.scoringPlay }]
  })
}

/** The lines of one half, for a court drawn `scale` points to the foot. */
export function courtLines(scale: number, right: boolean): string {
  const x = (feet: number) => ((right ? COURT.width - feet : feet) * scale).toFixed(1)
  const y = (feet: number) => (feet * scale).toFixed(1)
  const r = (23.75 * scale).toFixed(1)
  const key = `M${x(0)} ${y(17)}H${x(19)}V${y(33)}H${x(0)}`
  const three = `M${x(0)} ${y(3)}H${x(14)}A${r} ${r} 0 0 ${right ? 0 : 1} ${x(14)} ${y(47)}H${x(0)}`
  const rim = (0.9 * scale).toFixed(1)
  const hoop = `M${x(HOOP - 0.9)} ${y(25)}A${rim} ${rim} 0 1 0 ${x(HOOP + 0.9)} ${y(25)}A${rim} ${rim} 0 1 0 ${x(HOOP - 0.9)} ${y(25)}`
  return key + three + hoop
}

/** Worth a line of its own: not a substitution, the end of a period or a review. */
export const isCourtPlay = (p: Any) => !!p.text && !/substitution|end period|end game|review|jumpball|challenge/i.test(p.type?.text ?? '')

/** "Brandon Miller makes 7-foot turnaround jump shot" → "Miller 7 ft jumper". */
export function courtText(p: Any): string {
  const text = String(p.text ?? '')
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  const shot = text.match(/^(.+?) (makes|misses) (?:(\d+)-foot )?(.+)$/)
  if (shot) {
    const [, who, how, feet, kind] = shot
    return `${[surname(who), feet && `${feet} ft`, shotKind(kind)].filter(Boolean).join(' ')}${how === 'misses' ? ', missed' : ''}`
  }
  const block = text.match(/^(.+?) blocks (.+?) ?'s /)
  if (block) return `${surname(block[1])} blocks ${surname(block[2])}`
  const timeout = text.match(/^(.+?) (?:full|short|20 sec\.?|official|coach's)? ?timeout$/i)
  if (timeout) return `${timeout[1]} timeout`
  // The name is everything before the first small word: "Tristan da Silva defensive rebound".
  const words = text.split(' ')
  const end = words.findIndex((w) => /^[a-z]/.test(w) && !/^(da|de|der|van|von|dos)$/.test(w))
  return end > 1 ? `${surname(words.slice(0, end).join(' '))} ${words.slice(end).join(' ')}` : text.charAt(0).toUpperCase() + text.slice(1)
}

function shotKind(kind: string) {
  const free = kind.match(/free throw.*?(\d) of (\d)/)
  if (free) return `free throw, ${free[1]} of ${free[2]}`
  if (/three point/.test(kind)) return 'three'
  if (/two point/.test(kind)) return 'two'
  if (/floating/.test(kind)) return 'floater'
  if (/jump|fade away/.test(kind) && !/hook/.test(kind)) return 'jumper'
  return kind.replace(/^(?:(?:driving|running|cutting|reverse|finger roll|turnaround) )+/, '').replace('alley oop', 'alley-oop')
}
