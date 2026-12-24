export interface PickLeg {
  kind: 'stat' | 'game' | 'market'
  outcome?: string
  player?: string
  label?: string
  side?: string
  line?: number
  /** The line reads as "4+" instead of "Over 3.5". */
  plus?: boolean
  team?: string
  market?: string
  text?: string
  pick?: string
}

export interface Pick {
  id: string
  owner: string
  subtitle: string
  platform?: string
  placed: string
  bought: number
  toPay: number
  legs: PickLeg[]
  result?: { status: string; payout: number; settledAt: string }
}

export interface LegSnapshot {
  status: string
  current?: number
  /** Its chance of winning, 0 to 1. */
  prob?: number | null
  note?: string
  game?: { detail: string; teams: { abbr: string; score: number }[] }
}

/** Live tracking for one pick; `legs` lines up with the pick's legs. */
export interface PickSnapshot {
  status: string
  validUntil: string
  sources: Record<string, { failed: boolean }>
  legs: LegSnapshot[]
}

export interface PicksFeed {
  plays: Pick[]
  snapshots: Record<string, PickSnapshot>
  /** Next page of history, or null on the last one. */
  cursor: string | null
  snapshotsUnavailable: boolean
  serverTime?: string
}

export type PicksView = 'active' | 'history'

const ORIGIN = 'https://jacobhays.beer'
const OWNER = 'tim'

/** "$20", "$23.98". */
export const money = (value: number) => value.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: Number.isInteger(value) ? 0 : 2 })

const STATS: Record<string, string> = {
  PTS: 'points',
  REB: 'rebounds',
  AST: 'assists',
  STL: 'steals',
  BLK: 'blocks',
  TO: 'turnovers',
  '3PM': 'threes',
  'FG MADE': 'field goals',
  REC: 'receptions',
  'REC YDS': 'receiving yards',
  'REC TD': 'receiving TDs',
  'RUSH YDS': 'rushing yards',
  'RUSH ATT': 'carries',
  'RUSH TD': 'rushing TDs',
  'RUSH + REC YDS': 'rushing, receiving yards',
  'RUSH + REC TD': 'rushing, receiving TDs',
  'PASS YDS': 'passing yards',
  'PASS ATT': 'passes',
  'PASS TD': 'passing TDs',
}
const stat = (label = '') =>
  STATS[label] ??
  label
    .split(' + ')
    .map((l) => STATS[l] ?? l.toLowerCase())
    .join(', ')

const lastName = (name = '') => name.split(' ').slice(1).join(' ') || name

/** Who or what a leg is about: "Fletcher", "LIB". */
export const legSubject = (leg: PickLeg) => (leg.kind === 'stat' ? lastName(leg.player) : leg.kind === 'market' ? (leg.pick ?? leg.text ?? '') : leg.market === 'total' ? 'Total' : (leg.team ?? ''))

/** "Fletcher rushing yards", "LIB to win", "LIB +3.5". A stat leg's line is `legLine`. */
export function legName(leg: PickLeg) {
  if (leg.kind === 'market') return [leg.text, leg.pick].filter(Boolean).join(', ')
  if (leg.kind === 'stat') return `${lastName(leg.player)} ${stat(leg.label)}`
  if (leg.market === 'moneyline') return `${leg.team} to win`
  if (leg.market === 'total') return `${leg.side === 'under' ? 'Under' : 'Over'} ${leg.line} points`
  return `${leg.team} ${Number(leg.line) > 0 ? '+' : ''}${leg.line}`
}

/** The number a stat leg has to reach, or stay under. */
export const legLine = (leg: PickLeg) => (leg.kind !== 'stat' || leg.line == null ? undefined : leg.plus ? leg.line + 0.5 : leg.line)

/** Whether a leg has won or looks likely to. Not every leg has a chance to go by. */
export function legOnTrack(leg: PickLeg, live?: LegSnapshot) {
  const status = leg.outcome ?? live?.status
  if (status === 'won') return true
  if (status === 'lost') return false
  if (live?.prob != null) return live.prob >= 0.5
  const line = legLine(leg)
  if (line == null || live?.current == null) return false
  return leg.side === 'under' ? live.current < line : live.current >= line
}

export async function getPicks(view: PicksView, cursor?: string | null): Promise<PicksFeed> {
  const params = new URLSearchParams({ owner: OWNER })
  if (view === 'active') params.set('status', 'open')
  else {
    params.set('read', 'history')
    if (cursor) params.set('cursor', cursor)
  }
  const res = await fetch(`${ORIGIN}/api/plays?${params}`)
  if (!res.ok) throw new Error('Picks is unavailable. Try again shortly.')
  const data = await res.json()
  // Active picks come as a plain list, history as pages.
  const all: Pick[] = Array.isArray(data) ? data : data.plays
  const plays = all.filter((p) => p.owner?.toLowerCase() === OWNER)
  const tracking = view === 'active' && plays.length ? await getSnapshots() : { snapshots: {}, snapshotsUnavailable: false }
  return { plays, ...tracking, cursor: Array.isArray(data) ? null : data.cursor }
}

/** Picks still show without live tracking, so a failure here is reported instead of thrown. */
async function getSnapshots(): Promise<Omit<PicksFeed, 'plays' | 'cursor'>> {
  try {
    const res = await fetch(`${ORIGIN}/api/snapshots`)
    if (!res.ok) throw new Error('Tracking is unavailable.')
    const { snapshots, serverTime } = await res.json()
    return { snapshots: snapshots ?? {}, serverTime, snapshotsUnavailable: !snapshots }
  } catch {
    return { snapshots: {}, snapshotsUnavailable: true }
  }
}
