import { useInfiniteQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import { Page } from '@/components/Page'
import { Button, Display, Empty, ErrorState, Loading, Muted, Rows, Rule, Section, Sections, Tabs, Text, usePullRefresh } from '@/components/ui'
import { tune } from '@/lib/pair'
import { getPicks, legLine, legName, legOnTrack, legSubject, money, type LegSnapshot, type Pick, type PickLeg, type PickSnapshot, type PicksView } from '@/lib/picks'
import { usePollWhileShown } from '@/lib/query'
import { QUIET } from '@/lib/teamSky'
import { colors, sizes } from '@/theme'

const VIEWS = [
  { value: 'active', label: 'Active' },
  { value: 'history', label: 'History' },
] as const

const GREEN = tune(colors.good)

/** Green for the share of legs on track, or of entries won. */
function shareSky(part: number, whole: number) {
  if (!part) return { colors: [QUIET], stops: [], live: false }
  if (part === whole) return { colors: [GREEN], stops: [], live: false }
  return { colors: [GREEN, QUIET], stops: [part / whole], live: false }
}

export default function PicksScreen() {
  const [view, setView] = useState<PicksView>('active')
  const enabled = usePollWhileShown()
  const q = useInfiniteQuery({
    queryKey: ['picks', view],
    queryFn: ({ pageParam }) => getPicks(view, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.cursor,
    enabled,
    refetchInterval: view === 'active' ? 20_000 : false,
  })
  const refresh = usePullRefresh(() => q.refetch())
  const feed = q.data?.pages[0]
  // A pick settling between page loads can land on two pages.
  const picks = [...new Map(q.data?.pages.flatMap((page) => page.plays).map((p) => [p.id, p])).values()]
  // How far the tracking server's clock is ahead of the phone's.
  const clockOffset = feed?.serverTime ? Date.parse(feed.serverTime) - q.dataUpdatedAt : 0

  const active = view === 'active'
  const legs = picks.flatMap((p) => p.legs.map((leg, i) => ({ leg, live: feed?.snapshots[p.id]?.legs[i] }))).filter((l) => l.leg.outcome || l.live)
  const part = active ? legs.filter((l) => legOnTrack(l.leg, l.live)).length : picks.filter((p) => p.result?.status === 'won').length
  const whole = active ? legs.length : picks.length

  return (
    <Page sky={shareSky(part, whole)} refreshControl={refresh}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
        <View style={{ flex: 1 }}>
          <Tabs value={view} onChange={setView} options={VIEWS} />
        </View>
        {whole ? (
          <Muted style={{ paddingBottom: 6 }}>
            {part} of {whole} {active ? 'on track' : 'won'}
          </Muted>
        ) : null}
      </View>
      {q.isPending ? <Loading /> : null}
      {q.isError ? <ErrorState error={q.error} retry={q.refetch} from="Picks" /> : null}
      {feed?.snapshotsUnavailable ? <Muted style={{ marginBottom: 20 }}>Live tracking is unavailable, so these are the picks as submitted.</Muted> : null}
      {q.isSuccess && !picks.length ? (
        <>
          <Rule />
          <Empty>{active ? 'No active picks.' : 'No settled picks yet.'}</Empty>
        </>
      ) : null}
      {active ? (
        <Sections>
          {picks.map((pick) => (
            <Slip key={pick.id} pick={pick} snapshot={feed?.snapshots[pick.id]} clockOffset={clockOffset} />
          ))}
        </Sections>
      ) : picks.length ? (
        <>
          <Rule />
          <Rows>
            {picks.map((pick) => (
              <Settled key={pick.id} pick={pick} />
            ))}
          </Rows>
        </>
      ) : null}
      {q.hasNextPage ? (
        <View style={{ marginTop: 24, alignItems: 'center' }}>
          <Button disabled={q.isFetchingNextPage} onPress={() => q.fetchNextPage()}>
            {q.isFetchingNextPage ? 'Loading' : 'Load older'}
          </Button>
        </View>
      ) : null}
    </Page>
  )
}

const count = (pick: Pick) => `${pick.legs.length} ${pick.legs.length === 1 ? 'leg' : 'legs'}`

const toneOf = (status?: string) => (status === 'won' ? colors.good : status === 'lost' ? colors.bad : undefined)

function Status({ children }: { children: string }) {
  return (
    <Text strong color={toneOf(children)}>
      {children[0].toUpperCase() + children.slice(1)}
    </Text>
  )
}

function Slip({ pick, snapshot, clockOffset }: { pick: Pick; snapshot?: PickSnapshot; clockOffset: number }) {
  return (
    <Section title={count(pick)}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingTop: 10, paddingBottom: 2 }}>
        <Muted>{pick.platform}</Muted>
        {snapshot ? <LiveStatus snapshot={snapshot} clockOffset={clockOffset} /> : <Status>Awaiting tracking</Status>}
      </View>
      <Rows>
        {pick.legs.map((leg, i) => (
          <Leg key={i} leg={leg} live={snapshot?.legs[i]} />
        ))}
      </Rows>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingTop: 14 }}>
        <Pay label={pick.bought ? 'Paid' : 'Bonus entry'} value={pick.bought ? money(pick.bought) : ''} />
        <Pay label="Wins" value={money(pick.toPay)} />
      </View>
    </Section>
  )
}

const Pay = ({ label, value }: { label: string; value: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
    <Muted>{label}</Muted>
    <Display size={sizes.points}>{value}</Display>
  </View>
)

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

/** The line sits here along the bar, so there's room to go past it. */
const LINE_AT = 72

function Leg({ leg, live }: { leg: PickLeg; live?: LegSnapshot }) {
  const line = legLine(leg)
  const now = live?.current
  const under = leg.side === 'under'
  const reached = line != null && now != null && now >= line
  const tone = toneOf(leg.outcome ?? live?.status) ?? (reached ? (under ? colors.bad : colors.good) : undefined)
  const status = leg.outcome ?? live?.status
  const game = live?.game && [...live.game.teams.map((t) => `${t.abbr} ${t.score}`), live.game.detail.replace(/^(.+) - (.+)$/, '$2 $1')].join(', ')
  const meta = [game, live?.note].filter(Boolean).join('. ')
  return (
    <View style={{ paddingVertical: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text strong style={{ flex: 1 }}>
          {legName(leg)}
        </Text>
        {line != null ? (
          <Display size={sizes.points} color={tone}>
            {now ?? '–'}
            <Display size={sizes.period} color={colors.mute}>
              {` / ${under ? 'under ' : ''}${line}`}
            </Display>
          </Display>
        ) : (
          <Status>{status ?? 'Pending'}</Status>
        )}
      </View>
      {line != null ? (
        <View style={{ height: 8, marginTop: 6, backgroundColor: colors.fill }}>
          <View style={{ height: 8, width: `${Math.min(100, line ? ((now ?? 0) / line) * LINE_AT : 0)}%`, backgroundColor: tone ?? colors.ink }} />
          <View style={{ position: 'absolute', left: `${LINE_AT}%`, top: -2, bottom: -2, width: 2, backgroundColor: colors.ink }} />
        </View>
      ) : null}
      {meta ? (
        <Muted size={sizes.small} style={{ marginTop: 6 }}>
          {meta}
        </Muted>
      ) : null}
    </View>
  )
}

/** A settled entry: what it was and what it paid. Tapping shows its legs. */
function Settled({ pick }: { pick: Pick }) {
  const [open, setOpen] = useState(false)
  const { status = '', payout = 0 } = pick.result ?? {}
  const won = status === 'won'
  return (
    <View>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 12 }}>
          <View style={{ flex: 1, gap: 3 }}>
            <Display numberOfLines={1}>{pick.legs.map(legSubject).join(', ')}</Display>
            <Muted size={sizes.small} numberOfLines={1}>
              {[pick.placed.match(/^\w+ \d+/)?.[0], count(pick), pick.platform].filter(Boolean).join(', ')}
            </Muted>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 3 }}>
            <Text strong color={won ? colors.good : status === 'lost' ? colors.bad : undefined}>
              {status === 'cashout' ? 'Cashed out' : status && status[0].toUpperCase() + status.slice(1)}
            </Text>
            <Muted size={sizes.small}>
              {pick.bought ? money(pick.bought) : 'Bonus'} to {money(payout)}
            </Muted>
          </View>
        </View>
      </Pressable>
      {open ? (
        <View style={{ paddingBottom: 12, gap: 6 }}>
          {pick.legs.map((leg, i) => {
            const line = legLine(leg)
            return (
              <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16 }}>
                <Muted size={sizes.small} style={{ flex: 1 }}>
                  {legName(leg)}
                  {line != null ? `, ${leg.side === 'under' ? `under ${line}` : leg.plus ? `${line}+` : `over ${line}`}` : ''}
                </Muted>
                {leg.outcome ? (
                  <Text size={sizes.small} color={toneOf(leg.outcome) ?? colors.mute}>
                    {leg.outcome}
                  </Text>
                ) : null}
              </View>
            )
          })}
        </View>
      ) : null}
    </View>
  )
}
