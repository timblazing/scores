import { useQueries, useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { createContext, lazy, Suspense, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { gameKey, GameGroup } from '@/components/GameRow'
import { SplitView } from '@/components/Layout'
import { openSearch } from '@/components/Search'
import { Empty, ErrorState, Segmented } from '@/components/ui'
import { getScoreboard, getTeamSchedule, isLeague, LEAGUE_IDS, LEAGUES, type Game, type LeagueId, type Scoreboard } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { addDays, dayLabel, fromYmd, shortDate, todayYmd, ymd } from '@/lib/format'
import { buildScoresFeed, dayRefetchMs, dayStaleMs } from '@/lib/scoresFeed'
import { useIsDesktop } from '@/lib/useMedia'
import { useSettings } from '@/lib/settings'

const Gamecast = lazy(() => import('./Game').then((m) => ({ default: m.Gamecast })))

type View = 'all' | LeagueId

const liveInterval = (q: { data?: Scoreboard | Scoreboard[] }) => {
  const games = [q.data ?? []].flat().flatMap((s) => s.games)
  return games.some((g) => g.state === 'in') ? 15_000 : 60_000
}

/** How list rows link and which one is open in the detail pane. */
interface Rows {
  href: (g: Game) => string
  selected?: string
  /** Feeds report their games in display order so the pane can open the first live one. */
  report: (games: Game[]) => void
}
const RowsCtx = createContext<Rows>({ href: (g) => `/${g.league}/game/${g.id}`, report: () => {} })

/** Each feed hands its games, in display order, to the page so the pane can pick a default. */
function useReport(games: Game[]) {
  const { report } = useContext(RowsCtx)
  const keys = games.map(gameKey).join()
  useEffect(() => {
    report(games)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys])
}

export function ScoresPage() {
  const [params, setParams] = useSearchParams()
  const desktop = useIsDesktop()
  const param = params.get('league')
  const view: View = LEAGUE_IDS.find((l) => l === param) ?? 'all'
  const date = params.get('d') || todayYmd()
  const [fallback, setFallback] = useState<string>()

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) (v == null ? next.delete(k) : next.set(k, v))
    setParams(next, { replace: true })
  }

  const picked = params.get('g') ?? undefined
  const selected = desktop ? (picked ?? fallback) : undefined
  const rows: Rows = {
    selected,
    href: (g) => {
      if (!desktop) return `/${g.league}/game/${g.id}`
      const next = new URLSearchParams(params)
      next.set('g', gameKey(g))
      return `?${next}`
    },
    report: (games) => {
      const first = games.find((g) => g.state === 'in') ?? games[0]
      setFallback(first && gameKey(first))
    },
  }
  const [selLeague, selId] = selected?.split(':') ?? []

  const list = (
    <>
      <div className="flex items-center justify-between px-4 pt-4 pb-3 lg:hidden">
        <h1 className="text-[30px] font-semibold tracking-[-0.02em]">Scores</h1>
        <button onClick={openSearch} aria-label="Search" className="btn grid size-9 place-items-center rounded-full text-muted">
          <Search size={17} />
        </button>
      </div>
      <div className="sticky top-[env(safe-area-inset-top)] z-30 space-y-2.5 border-b border-line bg-bg/90 px-3 pt-1 pb-2.5 backdrop-blur-xl lg:top-0 lg:bg-sidebar/95 lg:px-4 lg:pt-4">
        <Segmented
          className="w-full"
          value={view}
          onChange={(v) => update({ league: v === 'all' ? null : v, w: null, st: null, g: null })}
          options={[{ value: 'all', label: 'All' }, ...LEAGUE_IDS.map((l) => ({ value: l, label: LEAGUES[l].name }))]}
        />
        {view === 'nfl' || view === 'cfb' ? (
          <WeekStrip key={view} league={view} week={params.get('w')} seasonType={params.get('st')} onWeek={(w, st) => update({ w, st, g: null })} />
        ) : (
          <DateStrip value={date} onChange={(d) => update({ d: d === todayYmd() ? null : d, g: null })} />
        )}
      </div>
      <div className="pb-4">
        {view === 'all' && date === todayYmd() ? (
          <FollowingFeed />
        ) : view === 'nfl' || view === 'cfb' ? (
          <WeekGames key={view} league={view} week={params.get('w')} seasonType={params.get('st')} />
        ) : (
          <DayGames date={date} leagues={view === 'all' ? LEAGUE_IDS : [view]} />
        )}
      </div>
    </>
  )

  return (
    <RowsCtx.Provider value={rows}>
      <SplitView
        list={list}
        detail={
          isLeague(selLeague) && selId ? (
            <Suspense fallback={<DetailSkeleton />}>
              <Gamecast key={selected} league={selLeague} id={selId} pane />
            </Suspense>
          ) : (
            <div className="grid h-full place-items-center p-10 text-[13px] text-faint">Pick a game to see the Gamecast.</div>
          )
        }
      />
    </RowsCtx.Provider>
  )
}

export function DetailSkeleton() {
  return (
    <div className="space-y-5 px-9 py-6" aria-busy="true" aria-label="Loading">
      <div className="h-4 w-64 animate-pulse rounded bg-surface" />
      <div className="h-24 animate-pulse rounded-card bg-surface" />
      <div className="h-10 animate-pulse rounded-card bg-surface" />
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="h-72 animate-pulse rounded-card bg-surface" />
        <div className="h-72 animate-pulse rounded-card bg-surface" />
      </div>
    </div>
  )
}

function DateStrip({ value, onChange }: { value: string; onChange: (d: string) => void }) {
  const days = useMemo(() => {
    const center = fromYmd(value)
    return Array.from({ length: 15 }, (_, i) => ymd(addDays(center, i - 7)))
  }, [value])
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('[aria-selected="true"]')
    const box = ref.current
    if (el && box) box.scrollLeft = el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2
  }, [value])

  const step = (n: number) => onChange(ymd(addDays(fromYmd(value), n)))
  const today = todayYmd()

  return (
    <div className="flex items-center gap-1">
      <button onClick={() => step(-1)} className="grid size-7 shrink-0 place-items-center rounded-md text-faint hover:text-fg" aria-label="Previous day">
        <ChevronLeft size={16} />
      </button>
      <div ref={ref} role="tablist" className="no-scrollbar flex flex-1 gap-0.5 overflow-x-auto scroll-smooth [mask-image:linear-gradient(to_right,transparent,#000_14px,#000_calc(100%-14px),transparent)]">
        {days.map((d) => {
          const on = d === value
          return (
            <button
              key={d}
              role="tab"
              aria-selected={on}
              aria-label={`${dayLabel(d)}, ${shortDate(d)}`}
              onClick={() => onChange(d)}
              className={clsx(
                'flex min-w-[46px] flex-1 shrink-0 flex-col items-center gap-px rounded-lg py-1.5 text-[11px] transition-colors',
                on ? 'bg-raised text-fg shadow-thumb' : 'text-faint hover:text-muted',
              )}
            >
              <span className={clsx(d === today && !on && 'text-fg-2')}>{d === today ? 'Today' : fromYmd(d).toLocaleDateString(undefined, { weekday: 'short' })}</span>
              <span className={clsx('font-mono text-[15px] font-medium', on ? 'text-fg' : 'text-fg-2')}>{fromYmd(d).getDate()}</span>
            </button>
          )
        })}
      </div>
      <button onClick={() => step(1)} className="grid size-7 shrink-0 place-items-center rounded-md text-faint hover:text-fg" aria-label="Next day">
        <ChevronRight size={16} />
      </button>
    </div>
  )
}

function useFavFirst(games: Game[]) {
  const { isFav } = useFavorites()
  const mine = games.filter((g) => isFav(g.league, g.home.id) || isFav(g.league, g.away.id))
  const rest = games.filter((g) => !mine.includes(g))
  return { mine, rest }
}

const ranked = (g: Game) => !!(g.home.rank || g.away.rank)

const byState = (a: Game, b: Game) => {
  const rank = { in: 0, pre: 1, post: 2 }
  return rank[a.state] - rank[b.state] || a.date.localeCompare(b.date)
}

function DayGames({ date, leagues }: { date: string; leagues: LeagueId[] }) {
  const q = useQuery({
    queryKey: ['day', date, leagues],
    queryFn: () => Promise.all(leagues.map((l) => getScoreboard(l, { date }))),
    staleTime: dayStaleMs(date, todayYmd()),
    refetchInterval: (query) => dayRefetchMs(date, todayYmd(), query.state.data?.flatMap((s) => s.games)),
  })
  const all = (q.data ?? []).flatMap((s) => s.games).sort(byState)
  const { mine, rest: others } = useFavFirst(all)
  // With several leagues on screen, college football is limited to Top 25 games.
  const shown = leagues.length > 1 ? others.filter((g) => g.league !== 'cfb' || ranked(g)) : others
  const live = shown.filter((g) => g.state === 'in')
  const rest = shown.filter((g) => g.state !== 'in')
  const groups = [
    { title: 'Following', games: mine },
    { title: 'Live', games: live, live: true },
    ...leagues.map((l) => ({ title: leagues.length > 1 ? LEAGUES[l].name : 'Games', games: rest.filter((g) => g.league === l) })),
  ].filter((g) => g.games.length)
  useReport(groups.flatMap((g) => g.games))

  if (q.isPending) return <ListLoading />
  if (q.isError) return <div className="p-3"><ErrorState error={q.error} retry={q.refetch} /></div>
  if (!groups.length)
    return <div className="p-3"><Empty>No {leagues.length > 1 ? '' : `${LEAGUES[leagues[0]].name} `}games {dayLabel(date) === 'Today' ? 'today' : `on ${shortDate(date)}`}.</Empty></div>
  return <>{groups.map((g) => <Group key={g.title} {...g} />)}</>
}

function ListLoading() {
  return (
    <div className="space-y-1 p-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-[62px] animate-pulse rounded-[10px] bg-surface" />
      ))}
    </div>
  )
}

/** Phones show three games a group with "See more"; the desktop list pane shows every game. */
function Group({ title, games, live }: { title?: string; games: Game[]; live?: boolean }) {
  const { href, selected } = useContext(RowsCtx)
  const desktop = useIsDesktop()
  const [expanded, setExpanded] = useState(false)
  const collapsible = !desktop && games.length > 4
  return (
    <GameGroup
      title={title}
      live={live}
      games={collapsible && !expanded ? games.slice(0, 3) : games}
      href={href}
      selected={selected}
      action={
        collapsible ? (
          <button className="-my-2 min-h-8 text-[12px] text-muted hover:text-fg" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            {expanded ? 'See less' : `See all ${games.length}`}
          </button>
        ) : undefined
      }
    />
  )
}

function FollowingFeed() {
  const { leagues } = useSettings()
  const { favs } = useFavorites()
  const today = todayYmd()
  // Yesterday and today load first; the week ahead (for Following's next matchups) follows once they settle.
  const days = Array.from({ length: 9 }, (_, i) => ymd(addDays(new Date(), i - 1)))
  const feedLeagues = [...new Set([...leagues, ...favs.map((f) => f.league)])]
  const dayQuery = (league: LeagueId, date: string, enabled = true) => ({
    queryKey: ['day', league, date],
    queryFn: () => getScoreboard(league, { date }),
    enabled,
    staleTime: dayStaleMs(date, today),
    refetchInterval: (q: { state: { data?: Scoreboard } }) => dayRefetchMs(date, today, q.state.data?.games),
  })
  const near = useQueries({ queries: feedLeagues.flatMap((league) => days.filter((d) => d <= today).map((date) => dayQuery(league, date))) })
  const ahead = useQueries({
    queries: feedLeagues.flatMap((league) => days.filter((d) => d > today).map((date) => dayQuery(league, date, near.every((r) => !r.isPending)))),
  })
  const results = [...near, ...ahead]
  const schedules = useQueries({
    queries: favs.flatMap((team) =>
      ['2', '3'].map((seasonType) => ({
        queryKey: ['schedule', team.league, team.id, seasonType],
        queryFn: () => getTeamSchedule(team.league, team.id, seasonType),
        staleTime: 300_000,
      })),
    ),
  })
  const { following, groups, unscheduled } = buildScoresFeed(
    results.flatMap((r) => r.data?.games ?? []),
    schedules.flatMap((r) => r.data?.games ?? []),
    favs,
    leagues,
    today,
  )
  useReport([...following, ...groups.flatMap((g) => g.games)])
  const queries = [...results, ...schedules]
  const failed = queries.filter((r) => r.isError)
  const loaded = queries.some((r) => r.data)
  const pending = near.some((r) => r.isPending) || schedules.some((r) => r.isPending)
  const retry = () => failed.forEach((r) => r.refetch())
  return (
    <>
      {failed.length > 0 && !loaded && !pending && <div className="p-3"><ErrorState error={failed[0].error} retry={retry} /></div>}
      {following.length > 0 && <Group title="Following" games={following} />}
      {pending && !following.length && !groups.length && <ListLoading />}
      {unscheduled.length > 0 && !schedules.some((r) => r.isPending || r.isError) && (
        <p className="px-5 pt-3 text-[12px] text-faint">{unscheduled.map((f) => f.name).join(', ')} · Awaiting the next scheduled game.</p>
      )}
      {groups.map((group) => (
        <Group key={group.league} title={LEAGUES[group.league].name} games={group.games} />
      ))}
      {!favs.length && !pending && <p className="px-5 pt-4 text-[12px] text-faint">Follow teams in Settings to pin their games to the top.</p>}
      {failed.length > 0 && loaded && (
        <p className="px-5 pt-4 text-[12px] text-muted">
          Some games couldn’t load from ESPN.{' '}
          <button onClick={retry} className="font-medium text-fg hover:underline">
            Try again
          </button>
        </p>
      )}
    </>
  )
}

/** The current-week call also carries the season calendar the week strip is built from. */
const currentWeekQuery = (league: LeagueId) => ({
  queryKey: ['sb', league, 'current'],
  queryFn: () => getScoreboard(league),
  refetchInterval: (q: { state: { data?: Scoreboard } }) => liveInterval(q.state),
})

function WeekStrip({ league, week, seasonType, onWeek }: { league: LeagueId; week: string | null; seasonType: string | null; onWeek: (w: string, st: string) => void }) {
  const current = useQuery(currentWeekQuery(league))
  const weeks = (current.data?.weeks ?? []).filter((w) => w.seasonType !== '1' && w.seasonType !== '4')
  const activeWeek = week ?? String(current.data?.week ?? '')
  const activeType = seasonType ?? String(current.data?.seasonType ?? '2')
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('[aria-selected="true"]')
    const box = ref.current
    if (el && box) box.scrollLeft = el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2
  }, [activeWeek, weeks.length])
  const at = weeks.findIndex((w) => w.week === activeWeek && w.seasonType === activeType)
  const step = (n: number) => {
    const w = weeks[at + n]
    if (w) onWeek(w.week, w.seasonType)
  }

  return (
    <div className="flex items-center gap-1">
      <button onClick={() => step(-1)} disabled={at <= 0} className="grid size-7 shrink-0 place-items-center rounded-md text-faint hover:text-fg disabled:opacity-30" aria-label="Previous week">
        <ChevronLeft size={16} />
      </button>
      <div ref={ref} role="tablist" className="no-scrollbar flex min-h-[46px] flex-1 gap-0.5 overflow-x-auto [mask-image:linear-gradient(to_right,transparent,#000_14px,#000_calc(100%-14px),transparent)]">
        {weeks.map((w) => {
          const on = w.week === activeWeek && w.seasonType === activeType
          return (
            <button
              key={w.seasonType + w.week}
              role="tab"
              aria-selected={on}
              onClick={() => onWeek(w.week, w.seasonType)}
              className={clsx(
                'flex min-w-[68px] shrink-0 flex-col items-center gap-px rounded-lg px-2 py-1.5 text-[11px] whitespace-nowrap transition-colors',
                on ? 'bg-raised text-fg shadow-thumb' : 'text-faint hover:text-muted',
              )}
            >
              <span className={clsx('text-[13px] font-medium', on ? 'text-fg' : 'text-fg-2')}>
                {w.seasonType === '3' ? w.label.replace(' Round', '') : w.label.replace('Week ', 'Wk ')}
              </span>
              <span className="font-mono text-[10.5px]">{w.detail}</span>
            </button>
          )
        })}
      </div>
      <button onClick={() => step(1)} disabled={at < 0 || at >= weeks.length - 1} className="grid size-7 shrink-0 place-items-center rounded-md text-faint hover:text-fg disabled:opacity-30" aria-label="Next week">
        <ChevronRight size={16} />
      </button>
    </div>
  )
}

function WeekGames({ league, week, seasonType }: { league: LeagueId; week: string | null; seasonType: string | null }) {
  const current = useQuery(currentWeekQuery(league))
  const selected = useQuery({
    queryKey: ['sb', league, week, seasonType, current.data?.year],
    queryFn: () => getScoreboard(league, { week: week!, seasonType: seasonType ?? '2', year: current.data?.year }),
    enabled: !!week && !!current.data,
    refetchInterval: (q) => liveInterval(q.state),
  })
  const data = week ? selected.data : current.data

  const games = [...(data?.games ?? [])].sort((a, b) => a.date.localeCompare(b.date))
  const { mine, rest } = useFavFirst(games)
  mine.sort(byState)
  // Live games first, then (college) Top 25, then everything else by day.
  const live = rest.filter((g) => g.state === 'in')
  const top = league === 'cfb' ? rest.filter((g) => g.state !== 'in' && ranked(g)) : []
  const days = new Map<string, Game[]>()
  for (const g of rest.filter((g) => !live.includes(g) && !top.includes(g))) {
    const key = new Date(g.date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
    days.set(key, [...(days.get(key) ?? []), g])
  }
  const groups = [
    { title: 'Following', games: mine },
    { title: 'Live', games: live, live: true },
    { title: 'Top 25', games: top },
    ...[...days].map(([title, games]) => ({ title, games })),
  ].filter((g) => g.games.length)
  useReport(groups.flatMap((g) => g.games))

  const q = week ? selected : current
  if (q.isPending) return <ListLoading />
  if (q.isError) return <div className="p-3"><ErrorState error={q.error} retry={q.refetch} /></div>
  if (!groups.length) return <div className="p-3"><Empty>No games scheduled this week.</Empty></div>
  return <>{groups.map((g) => <Group key={g.title} {...g} />)}</>
}
