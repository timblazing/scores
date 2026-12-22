import { useInfiniteQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { Card, Empty, Muted, Segmented, Text, usePullRefresh } from '@/components/ui'
import { getPicks, legLabel, money, type LegSnapshot, type Pick, type PickLeg, type PickSnapshot, type PicksView } from '@/lib/picks'
import { colors } from '@/theme'

const VIEWS = [
  { value: 'active', label: 'Active' },
  { value: 'history', label: 'History' },
] as const

export default function PicksScreen() {
  const [view, setView] = useState<PicksView>('active')
  const q = useInfiniteQuery({
    queryKey: ['picks', view],
    queryFn: ({ pageParam }) => getPicks(view, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.cursor,
    refetchInterval: view === 'active' ? 20_000 : false,
  })
  const refresh = usePullRefresh(() => q.refetch())
  const feed = q.data?.pages[0]
  // A pick settling between page loads can land on two pages.
  const picks = [...new Map(q.data?.pages.flatMap((page) => page.plays).map((p) => [p.id, p])).values()]
  // How far the tracking server's clock is ahead of the phone's.
  const clockOffset = feed?.serverTime ? Date.parse(feed.serverTime) - q.dataUpdatedAt : 0

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" refreshControl={refresh} contentContainerStyle={{ padding: 12, paddingBottom: 120, gap: 16 }}>
      <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: '600', paddingHorizontal: 4 }}>
        Tim’s picks
      </Text>
      <Segmented value={view} onChange={setView} options={VIEWS} />
      {q.isPending && <Muted>Loading picks…</Muted>}
      {q.isError && (
        <Card style={{ padding: 16, gap: 12 }}>
          <Text>Couldn’t refresh Picks.</Text>
          <Pressable accessibilityRole="button" onPress={() => q.refetch()}>
            <Text>Try again</Text>
          </Pressable>
        </Card>
      )}
      {feed?.snapshotsUnavailable && <Muted>Live tracking is unavailable. Your submitted picks are shown below.</Muted>}
      {q.isSuccess && !picks.length && <Empty>{view === 'active' ? 'No active picks for Tim.' : 'No settled picks for Tim yet.'}</Empty>}
      {picks.map((pick) => (
        <PickCard key={pick.id} pick={pick} snapshot={feed?.snapshots[pick.id]} clockOffset={clockOffset} />
      ))}
      {q.hasNextPage && (
        <Pressable accessibilityRole="button" disabled={q.isFetchingNextPage} onPress={() => q.fetchNextPage()} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Text>{q.isFetchingNextPage ? 'Loading…' : 'Load older picks'}</Text>
        </Pressable>
      )}
    </ScrollView>
  )
}

function PickCard({ pick, snapshot, clockOffset }: { pick: Pick; snapshot?: PickSnapshot; clockOffset: number }) {
  const { result } = pick
  return (
    <Card style={{ padding: 16, gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <Text style={{ flex: 1, fontSize: 17, fontWeight: '600' }}>{pick.subtitle}</Text>
        {result ? <Status>{result.status}</Status> : snapshot ? <LiveStatus snapshot={snapshot} clockOffset={clockOffset} /> : <Status>Awaiting tracking</Status>}
      </View>
      <Muted style={{ fontSize: 12 }}>{[pick.platform, pick.placed].filter(Boolean).join(' · ')}</Muted>
      {pick.legs.map((leg, i) => (
        <Leg key={i} leg={leg} live={snapshot?.legs[i]} settled={!!result} />
      ))}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <Muted style={{ fontSize: 13 }}>{pick.bought === 0 ? 'Bonus entry' : `${money(pick.bought)} wagered`}</Muted>
        <Text style={{ fontSize: 13 }}>{result ? `${money(result.payout)} returned` : `${money(pick.toPay)} potential payout`}</Text>
      </View>
    </Card>
  )
}

function Status({ children }: { children: string }) {
  const color = children === 'won' ? colors.win : children === 'lost' ? colors.bad : colors.muted
  return <Text style={{ fontSize: 13, textTransform: 'capitalize', color }}>{children}</Text>
}

function LiveStatus({ snapshot, clockOffset }: { snapshot: PickSnapshot; clockOffset: number }) {
  const expired = useExpired(Date.parse(snapshot.validUntil) - clockOffset)
  const failed = Object.values(snapshot.sources).some((source) => source.failed)
  return <Status>{expired || failed ? 'Tracking delayed' : snapshot.status}</Status>
}

/** Whether the phone's clock has passed `at`. Re-renders once, when it does. */
function useExpired(at: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, at - Date.now()) + 50)
    return () => clearTimeout(timer)
  }, [at])
  return !(now <= at)
}

function Leg({ leg, live, settled }: { leg: PickLeg; live?: LegSnapshot; settled: boolean }) {
  return (
    <View style={{ paddingVertical: 10, borderTopWidth: 1, borderColor: colors.line, gap: 4 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Text style={{ flex: 1, fontSize: 14 }}>{legLabel(leg)}</Text>
        <Muted style={{ fontSize: 13 }}>
          {live?.current ?? '—'} · {leg.outcome ?? live?.status ?? (settled ? 'Settled' : 'Pending')}
        </Muted>
      </View>
      {live?.game && (
        <Muted style={{ fontSize: 12 }}>
          {live.game.teams.map((t) => `${t.abbr} ${t.score}`).join(' · ')} · {live.game.detail}
        </Muted>
      )}
      {live?.note && <Muted style={{ fontSize: 12 }}>{live.note}</Muted>}
    </View>
  )
}
