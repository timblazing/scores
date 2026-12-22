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

export const money = (value: number) => value.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

export function legLabel(leg: PickLeg) {
  const overUnder = `${leg.side === 'under' ? 'Under' : 'Over'} ${leg.line}`
  if (leg.kind === 'market') return `${leg.text ?? ''} · ${leg.pick ?? ''}`
  if (leg.kind === 'stat') return `${leg.player} · ${leg.plus ? `${Number(leg.line) + 0.5}+` : overUnder} ${leg.label ?? ''}`
  if (leg.market === 'moneyline') return `${leg.team} moneyline`
  if (leg.market === 'total') return `${overUnder} total`
  return `${leg.team} ${Number(leg.line) > 0 ? '+' : ''}${leg.line}`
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
