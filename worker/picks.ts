// Read-only, fixed upstream. Never accept an owner or arbitrary URL from the caller.
const ORIGIN = 'https://jacobhays.beer'
export async function picksFeed(request: Request): Promise<Response> {
  if (request.method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 })
  const params = new URL(request.url).searchParams
  const history = params.get('view') === 'history'
  const upstream = new URL('/api/plays', ORIGIN)
  upstream.searchParams.set('owner', 'tim')
  if (history) {
    upstream.searchParams.set('read', 'history')
    const cursor = params.get('cursor')
    if (cursor) {
      if (cursor.length > 100) return Response.json({ error: 'Invalid cursor' }, { status: 400 })
      upstream.searchParams.set('cursor', cursor)
    }
  } else upstream.searchParams.set('status', 'open')
  try {
    const res = await fetch(upstream, { signal: AbortSignal.timeout(10_000) })
    if (!res.ok) throw new Error('plays unavailable')
    const data = await res.json() as { plays: Record<string, unknown>[]; cursor: string | null } | Record<string, unknown>[]
    const list = Array.isArray(data) ? data : data.plays
    if (!Array.isArray(list)) throw new Error('invalid plays')
    const plays = list.filter(p => typeof p.owner === 'string' && p.owner.toLowerCase() === 'tim')
    let snapshots: Record<string, unknown> = {}
    let snapshotsUnavailable = false
    let serverTime: string | undefined
    if (!history && plays.length) {
      try {
        const res = await fetch(`${ORIGIN}/api/snapshots`, { signal: AbortSignal.timeout(10_000) })
        if (!res.ok) throw new Error('snapshots unavailable')
        const feed = await res.json() as { snapshots: Record<string, unknown>; serverTime: string }
        snapshots = Object.fromEntries(plays.flatMap(p => feed.snapshots[String(p.id)] ? [[String(p.id), feed.snapshots[String(p.id)]]] : []))
        serverTime = feed.serverTime
      } catch { snapshotsUnavailable = true }
    }
    return Response.json({ plays, snapshots, serverTime, cursor: Array.isArray(data) ? null : data.cursor, snapshotsUnavailable }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return Response.json({ error: 'Picks is unavailable' }, { status: 502, headers: { 'Cache-Control': 'no-store' } })
  }
}
