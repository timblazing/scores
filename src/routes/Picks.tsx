import { useInfiniteQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Empty, Loading, PageHeader, Tabs } from '@/components/ui'
import { getPicks, legLabel, money, type Pick, type PickSnapshot } from '@/lib/picks'

export function PicksPage() {
  const [clock, setClock] = useState(() => Date.now())
  useEffect(() => { const timer = setInterval(() => setClock(Date.now()), 1000); return () => clearInterval(timer) }, [])
  const [view, setView] = useState<'active' | 'history'>('active')
  const q = useInfiniteQuery({ queryKey: ['picks', view], initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => getPicks(view, pageParam), getNextPageParam: page => page.cursor,
    refetchInterval: view === 'active' ? 20_000 : false })
  const pages = q.data?.pages ?? []
  const plays = [...new Map(pages.flatMap(p => p.plays).map(p => [p.id, p])).values()]
  const feed = pages[0]
  // Advance the source clock between refreshes; do not let a skewed device clock hide staleness.
  const now = feed?.serverTime ? Date.parse(feed.serverTime) + Math.max(0, clock - q.dataUpdatedAt) : clock
  return <>
    <PageHeader title="Picks"><span className="text-sm text-muted">Tim</span></PageHeader>
    <Tabs value={view} onChange={setView} options={[{ value: 'active', label: 'Active' }, { value: 'history', label: 'History' }]} />
    <div className="space-y-4 px-3 pt-4 lg:px-0">
      <p className="text-sm text-muted">Tim’s picks, tracked live from Picks.</p>
      {q.isPending && <Loading />}
      {q.isError && <div role="alert" className="rounded-card border border-line bg-surface shadow-card p-5"><p>Couldn’t refresh Picks.</p><button onClick={() => q.refetch()} className="mt-3 text-sm underline">Try again</button></div>}
      {feed?.snapshotsUnavailable && <p role="status" className="text-sm text-muted">Live tracking is unavailable. Your submitted picks are shown below.</p>}
      {!q.isPending && !q.isError && !plays.length && <Empty>{view === 'active' ? 'No active picks for Tim.' : 'No settled picks for Tim yet.'}</Empty>}
      {plays.map(p => <PickCard key={p.id} pick={p} snapshot={feed?.snapshots[p.id]} now={now} />)}
      {q.hasNextPage && <button disabled={q.isFetchingNextPage} onClick={() => q.fetchNextPage()} className="w-full btn rounded-lg p-3 text-sm">{q.isFetchingNextPage ? 'Loading…' : 'Load older picks'}</button>}
    </div>
  </>
}
function PickCard({ pick, snapshot, now }: { pick: Pick; snapshot?: PickSnapshot; now: number }) {
  const stale = !!snapshot && (!(now <= Date.parse(snapshot.validUntil)) || Object.values(snapshot.sources).some(s => s.failed))
  const status = pick.result?.status ?? (snapshot ? stale ? 'Tracking delayed' : snapshot.status : 'Awaiting tracking')
  return <article className="rounded-card border border-line bg-surface p-4 sm:p-5">
    <header className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0"><h2 className="text-base font-semibold break-words">{pick.subtitle}</h2><p className="mt-1 text-xs text-muted">{pick.platform} · {pick.placed}</p></div>
      <span className={`text-sm capitalize ${status === 'won' ? 'text-win' : status === 'lost' ? 'text-live' : 'text-muted'}`}>{status}</span>
    </header>
    <ul className="my-4 divide-y divide-line">{pick.legs.map((leg, i) => {
      const live = snapshot?.legs[i]
      return <li key={i} className="flex justify-between gap-3 py-3 text-sm"><div className="min-w-0"><p className="break-words">{legLabel(leg)}</p>{live?.game && <p className="mt-1 text-xs text-muted">{live.game.teams.map(t => `${t.abbr} ${t.score}`).join(' · ')} · {live.game.detail}</p>}{live?.note && <p className="mt-1 text-xs text-muted">{live.note}</p>}</div><div className="shrink-0 text-right"><p>{live?.current ?? '—'}</p><p className="mt-1 text-xs capitalize text-muted">{leg.outcome ?? live?.status ?? (pick.result ? 'Settled' : 'Pending')}</p></div></li>
    })}</ul>
    <footer className="flex justify-between gap-3 text-sm"><span className="text-muted">{pick.bought === 0 ? 'Bonus entry' : `${money(pick.bought)} wagered`}</span><span>{pick.result ? `${money(pick.result.payout)} returned` : `${money(pick.toPay)} potential payout`}</span></footer>
  </article>
}
