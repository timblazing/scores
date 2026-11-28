export interface PickLeg {
  kind: 'stat' | 'game' | 'market'; outcome?: string; player?: string; label?: string; side?: string; line?: number; plus?: boolean
  team?: string; market?: string; text?: string; pick?: string
}
export interface Pick {
  id: string; owner: string; subtitle: string; platform?: string; placed: string; bought: number; toPay: number; legs: PickLeg[]
  result?: { status: string; payout: number; settledAt: string }
}
export interface PickSnapshot {
  status: string; validUntil: string; sources: Record<string, { failed: boolean }>
  legs: { status: string; current?: number; note?: string; game?: { detail: string; teams: { abbr: string; score: number }[] } }[]
}
export interface PicksFeed { plays: Pick[]; snapshots: Record<string, PickSnapshot>; cursor: string | null; snapshotsUnavailable: boolean; serverTime?: string }
export const money = (value: number) => value.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
export function legLabel(leg: PickLeg) {
  if (leg.kind === 'market') return `${leg.text ?? ''} · ${leg.pick ?? ''}`
  if (leg.kind === 'stat') return `${leg.player} · ${leg.plus ? `${Number(leg.line) + 0.5}+` : `${leg.side === 'under' ? 'Under' : 'Over'} ${leg.line}`} ${leg.label ?? ''}`
  if (leg.market === 'moneyline') return `${leg.team} moneyline`
  if (leg.market === 'total') return `${leg.side === 'under' ? 'Under' : 'Over'} ${leg.line} total`
  return `${leg.team} ${Number(leg.line) > 0 ? '+' : ''}${leg.line}`
}
const ORIGIN = 'https://jacobhays.beer'
export async function getPicks(view: string, cursor?: string | null): Promise<PicksFeed> {
  const params = new URLSearchParams({ owner: 'tim' })
  if (view === 'history') { params.set('read', 'history'); if (cursor) params.set('cursor', cursor) }
  else params.set('status', 'open')
  const res = await fetch(`${ORIGIN}/api/plays?${params}`)
  if (!res.ok) throw new Error('Picks is unavailable. Try again shortly.')
  const data = await res.json()
  const plays: Pick[] = (Array.isArray(data) ? data : data.plays).filter((p: Pick) => typeof p.owner === 'string' && p.owner.toLowerCase() === 'tim')
  let snapshots: Record<string, PickSnapshot> = {}
  let serverTime: string | undefined
  let snapshotsUnavailable = false
  if (view !== 'history' && plays.length) {
    try {
      const response = await fetch(`${ORIGIN}/api/snapshots`)
      if (!response.ok) throw new Error('tracking unavailable')
      const feed = await response.json()
      snapshots = Object.fromEntries(plays.flatMap(p => feed.snapshots[p.id] ? [[p.id, feed.snapshots[p.id]]] : []))
      serverTime = feed.serverTime
    } catch { snapshotsUnavailable = true }
  }
  return { plays, snapshots, serverTime, snapshotsUnavailable, cursor: Array.isArray(data) ? null : data.cursor }
}
