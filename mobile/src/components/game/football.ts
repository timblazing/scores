// Football play-by-play helpers: play titles and drives.
import type { Game } from '@/lib/espn'

type Any = any

/** Short ESPN-style headline for a play: "12-yd Pass", "Incompletion", "Touchdown". */
export function playTitle(p: Any): string {
  const t = String(p.type?.text ?? '')
  const y = Number(p.statYardage ?? 0)
  if (/touchdown/i.test(t)) return 'Touchdown'
  if (/field goal good/i.test(t)) return 'Field Goal'
  if (/field goal|missed fg/i.test(t)) return 'Missed FG'
  if (/two.?point/i.test(t)) return '2-pt Conversion'
  if (/extra point/i.test(t)) return 'Extra Point'
  if (/incompletion/i.test(t)) return 'Incompletion'
  if (/interception/i.test(t)) return 'Interception'
  if (/sack/i.test(t)) return y ? `${Math.abs(y)}-yd Sack` : 'Sack'
  if (/fumble/i.test(t)) return 'Fumble'
  if (/penalty/i.test(t)) return y ? `${Math.abs(y)}-yd Penalty` : 'Penalty'
  if (/pass reception|^pass$/i.test(t)) return y > 0 ? `${y}-yd Pass` : y < 0 ? `${-y}-yd Loss` : 'No Gain'
  if (/rush/i.test(t)) return y > 0 ? `${y}-yd Run` : y < 0 ? `${-y}-yd Loss` : 'No Gain'
  if (/kickoff/i.test(t)) return 'Kickoff'
  if (/punt/i.test(t)) return 'Punt'
  if (/end period/i.test(t)) return 'End of Quarter'
  if (/end of half/i.test(t)) return 'Halftime'
  return t || 'Play'
}

/** Big moments for the Key Plays filter. */
export function isKeyPlay(p: Any) {
  const t = String(p.type?.text ?? '')
  if (p.scoringPlay || p.isTurnover) return true
  if (/interception|fumble|blocked|safety|sack/i.test(t)) return true
  if (/penalty/i.test(t)) return false
  if (/kickoff|punt/i.test(t)) return /return|touchdown/i.test(String(p.text)) && Math.abs(Number(p.statYardage ?? 0)) >= 30
  return Math.abs(Number(p.statYardage ?? 0)) >= 20 || (p.start?.down === 4 && /rush|pass/i.test(t))
}

export interface Drive {
  id: string
  teamId?: string
  description?: string
  title: string
  period: number
  plays: Any[]
  current: boolean
  isScore?: boolean
}

/** All drives in order, the live one (if any) last. */
export function allDrives(raw: Any, game: Game): Drive[] {
  const prev: Any[] = raw.drives?.previous ?? []
  const cur = raw.drives?.current
  const list = cur && !prev.some((d) => d.id === cur.id) ? [...prev, cur] : prev
  return list.map((d) => {
    const current = game.state === 'in' && cur?.id === d.id && !d.result
    return {
      id: String(d.id),
      teamId: d.team?.id ? String(d.team.id) : undefined,
      description: d.description,
      title: current ? 'Now' : (d.displayResult ?? d.result ?? 'Drive'),
      period: d.start?.period?.number ?? d.plays?.[0]?.period?.number ?? 0,
      plays: d.plays ?? [],
      current,
      isScore: d.isScore,
    }
  })
}

/** ESPN can list a play under two drives; keeps the first of each. */
export function uniquePlays(plays: Any[]): Any[] {
  const seen = new Set<string>()
  return plays.filter((p) => {
    if (seen.has(p.id)) return false
    seen.add(p.id)
    return true
  })
}
