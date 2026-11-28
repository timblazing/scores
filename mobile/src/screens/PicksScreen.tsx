import { useInfiniteQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { Card, Muted, Text, usePullRefresh } from '@/components/ui'
import { getPicks, legLabel, money } from '@/lib/picks'
import { colors } from '@/theme'

export default function PicksScreen() {
  const [clock, setClock] = useState(() => Date.now())
  useEffect(() => { const timer = setInterval(() => setClock(Date.now()), 1000); return () => clearInterval(timer) }, [])
  const [view, setView] = useState<'active' | 'history'>('active')
  const q = useInfiniteQuery({ queryKey: ['picks', view], initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => getPicks(view, pageParam), getNextPageParam: page => page.cursor,
    refetchInterval: view === 'active' ? 20_000 : false })
  const refresh = usePullRefresh(() => q.refetch())
  const feed = q.data?.pages[0]
  const picks = [...new Map((q.data?.pages ?? []).flatMap(p => p.plays).map(p => [p.id, p])).values()]
  const now = feed?.serverTime ? Date.parse(feed.serverTime) + Math.max(0, clock - q.dataUpdatedAt) : clock
  return <ScrollView contentInsetAdjustmentBehavior="automatic" refreshControl={refresh} contentContainerStyle={{ padding: 12, paddingBottom: 120, gap: 16 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 }}>
      <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: '600' }}>Tim’s picks</Text>
    </View>
    <View style={{ flexDirection: 'row', gap: 8 }}>{(['active', 'history'] as const).map(v => <Pressable key={v} accessibilityRole="tab" accessibilityState={{ selected: view === v }} onPress={() => setView(v)} style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: view === v ? colors.raised : colors.surface }}><Text>{v === 'active' ? 'Active' : 'History'}</Text></Pressable>)}</View>
    {q.isPending && <Muted>Loading picks…</Muted>}
    {q.isError && <Card style={{ padding: 16, gap: 12 }}><Text>Couldn’t refresh Picks.</Text><Pressable accessibilityRole="button" onPress={() => q.refetch()}><Text>Try again</Text></Pressable></Card>}
    {feed?.snapshotsUnavailable && <Muted>Live tracking is unavailable. Your submitted picks are shown below.</Muted>}
    {!q.isPending && !q.isError && !picks.length && <Card style={{ padding: 20 }}><Muted>{view === 'active' ? 'No active picks for Tim.' : 'No settled picks for Tim yet.'}</Muted></Card>}
    {picks.map(p => {
      const snapshot = feed?.snapshots[p.id]
      const stale = snapshot && (!(now <= Date.parse(snapshot.validUntil)) || Object.values(snapshot.sources).some(s => s.failed))
      const status = p.result?.status ?? (snapshot ? stale ? 'Tracking delayed' : snapshot.status : 'Awaiting tracking')
      return <Card key={p.id} style={{ padding: 16, gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><Text style={{ flex: 1, fontSize: 17, fontWeight: '600' }}>{p.subtitle}</Text><Text style={{ fontSize: 13, textTransform: 'capitalize', color: status === 'won' ? colors.win : status === 'lost' ? colors.live : colors.muted }}>{status}</Text></View>
        <Muted style={{ fontSize: 12 }}>{p.platform} · {p.placed}</Muted>
        {p.legs.map((leg, i) => { const live = snapshot?.legs[i]; return <View key={i} style={{ paddingVertical: 10, borderTopWidth: 1, borderColor: colors.line, gap: 4 }}><View style={{ flexDirection: 'row', gap: 12 }}><Text style={{ flex: 1, fontSize: 14 }}>{legLabel(leg)}</Text><Muted style={{ fontSize: 13 }}>{live?.current ?? '—'} · {leg.outcome ?? live?.status ?? (p.result ? 'Settled' : 'Pending')}</Muted></View>{live?.game && <Muted style={{ fontSize: 12 }}>{live.game.teams.map(t => `${t.abbr} ${t.score}`).join(' · ')} · {live.game.detail}</Muted>}{live?.note && <Muted style={{ fontSize: 12 }}>{live.note}</Muted>}</View> })}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><Muted style={{ fontSize: 13 }}>{p.bought === 0 ? 'Bonus entry' : `${money(p.bought)} wagered`}</Muted><Text style={{ fontSize: 13 }}>{p.result ? `${money(p.result.payout)} returned` : `${money(p.toPay)} potential payout`}</Text></View>
      </Card>
    })}
    {q.hasNextPage && <Pressable accessibilityRole="button" disabled={q.isFetchingNextPage} onPress={() => q.fetchNextPage()} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><Text>{q.isFetchingNextPage ? 'Loading…' : 'Load older picks'}</Text></Pressable>}
  </ScrollView>
}
