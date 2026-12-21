import { useQueries, useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { Card, Empty, ErrorState, Loading, Logo, PageHeader } from '@/components/ui'
import { getScoreboard, type Game, type LeagueId, type Side } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { addDays, fromYmd, time, todayYmd, ymd } from '@/lib/format'
import { dayStaleMs } from '@/lib/scoresFeed'
import { useLeague } from '@/lib/sports'
import { currentWeekQuery, WeekStrip } from './Scores'

/** A sport's full slate, one card per day. Football goes by week, the NBA by calendar week. */
export function SchedulePage() {
  const league = useLeague()
  return league === 'nba' ? <DaysSchedule key={league} league={league} /> : <WeekSchedule key={league} league={league} />
}

function WeekSchedule({ league }: { league: LeagueId }) {
  const [params, setParams] = useSearchParams()
  const week = params.get('w')
  const seasonType = params.get('st')
  const current = useQuery(currentWeekQuery(league))
  const selected = useQuery({
    queryKey: ['sb', league, week, seasonType, current.data?.year],
    queryFn: () => getScoreboard(league, { week: week!, seasonType: seasonType ?? '2', year: current.data?.year }),
    enabled: !!week && !!current.data,
  })
  const q = week ? selected : current
  const label = (current.data?.weeks ?? []).find(
    (w) => w.week === (week ?? String(current.data?.week)) && w.seasonType === (seasonType ?? String(current.data?.seasonType)),
  )
  return (
    <div>
      <PageHeader title="Schedule" sub={label ? `${label.label} · ${label.detail}` : undefined} />
      <div className="space-y-4 px-3 lg:px-0">
        <div className="rounded-card border border-line bg-sidebar p-1.5">
          <WeekStrip league={league} week={week} seasonType={seasonType} onWeek={(w, st) => setParams({ w, st }, { replace: true })} />
        </div>
        {q.isPending && <Loading rows={6} />}
        {q.isError && <ErrorState error={q.error} retry={q.refetch} />}
        {q.data && <Days games={q.data.games} league={league} />}
      </div>
    </div>
  )
}

/** Monday to Sunday around the chosen date. */
function DaysSchedule({ league }: { league: LeagueId }) {
  const [params, setParams] = useSearchParams()
  const anchor = fromYmd(params.get('d') ?? todayYmd())
  const monday = addDays(anchor, -((anchor.getDay() + 6) % 7))
  const days = Array.from({ length: 7 }, (_, i) => ymd(addDays(monday, i)))
  const today = todayYmd()
  const results = useQueries({
    queries: days.map((date) => ({
      queryKey: ['day', league, date],
      queryFn: () => getScoreboard(league, { date }),
      staleTime: dayStaleMs(date, today),
    })),
  })
  const step = (n: number) => {
    const d = ymd(addDays(monday, n * 7))
    setParams(days.includes(today) && n === 0 ? {} : { d }, { replace: true })
  }
  const range = `${fromYmd(days[0]).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${fromYmd(days[6]).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
  const failed = results.find((r) => r.isError)
  return (
    <div>
      <PageHeader title="Schedule" sub={days.includes(today) ? `This week · ${range}` : range}>
        <div className="flex items-center gap-1.5">
          {!days.includes(today) && (
            <button onClick={() => setParams({}, { replace: true })} className="btn h-8 rounded-lg px-3 text-[13px] font-medium">
              This week
            </button>
          )}
          <button onClick={() => step(-1)} aria-label="Previous week" className="btn grid size-8 place-items-center rounded-lg text-muted hover:text-fg">
            <ChevronLeft size={16} />
          </button>
          <button onClick={() => step(1)} aria-label="Next week" className="btn grid size-8 place-items-center rounded-lg text-muted hover:text-fg">
            <ChevronRight size={16} />
          </button>
        </div>
      </PageHeader>
      <div className="space-y-4 px-3 lg:px-0">
        {results.some((r) => r.isPending) && <Loading rows={6} />}
        {failed && <ErrorState error={failed.error} retry={() => results.forEach((r) => r.isError && r.refetch())} />}
        {results.every((r) => r.data) && <Days games={results.flatMap((r) => r.data!.games)} league={league} />}
      </div>
    </div>
  )
}

const COLS = 'sm:grid-cols-[minmax(0,1fr)_10rem_6rem] lg:grid-cols-[minmax(0,1fr)_11rem_7rem_minmax(0,13rem)]'

function Days({ games, league }: { games: Game[]; league: LeagueId }) {
  if (!games.length) return <Empty>No games scheduled.</Empty>
  const days = new Map<string, Game[]>()
  for (const g of [...games].sort((a, b) => a.date.localeCompare(b.date))) {
    const key = ymd(new Date(g.date))
    days.set(key, [...(days.get(key) ?? []), g])
  }
  const today = todayYmd()
  return (
    <>
      {[...days].map(([day, list]) => (
        <Card
          key={day}
          title={
            <span className="flex items-baseline gap-2">
              {fromYmd(day).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
              {day === today && <span className="text-[12px] font-medium text-faint">Today</span>}
            </span>
          }
          action={<span className="font-mono text-[12px] text-faint">{list.length}</span>}
        >
          <div className={`hidden gap-4 sm:grid ${COLS} border-b border-line px-4 pb-2 font-mono text-[11px] text-faint`}>
            <span>Matchup</span>
            <span>Result</span>
            <span>TV</span>
            <span className="hidden lg:block">Venue</span>
          </div>
          <ul className="divide-y divide-line">
            {list.map((g) => (
              <ScheduleRow key={g.id} game={g} league={league} />
            ))}
          </ul>
        </Card>
      ))}
    </>
  )
}

function ScheduleRow({ game, league }: { game: Game; league: LeagueId }) {
  return (
    <li>
      <Link
        to={`/${league}/game/${game.id}`}
        className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-2.5 transition-colors hover:bg-hover ${COLS}`}
      >
        <span className="flex min-w-0 items-center gap-2 text-[14px]">
          <Team side={game.away} game={game} />
          <span className="text-[12px] text-faint">@</span>
          <Team side={game.home} game={game} />
        </span>
        <Result game={game} />
        <span className="hidden truncate text-[12px] text-muted sm:block">{game.broadcast?.split(',')[0] ?? '—'}</span>
        <span className="hidden truncate text-[12px] text-faint lg:block">{game.venue}</span>
      </Link>
    </li>
  )
}

function Team({ side, game }: { side: Side; game: Game }) {
  const { isFav } = useFavorites()
  const lost = game.state === 'post' && side.winner === false
  return (
    <span className={clsx('flex min-w-0 items-center gap-2', lost && 'text-muted')}>
      <Logo src={side.logo} alt="" size={20} />
      {side.rank && <span className="font-mono text-[11px] text-faint">{side.rank}</span>}
      <span className="truncate font-medium">
        <span className="sm:hidden">{side.abbr}</span>
        <span className="hidden sm:inline">{side.name}</span>
      </span>
      {isFav(game.league, side.id) && <span className="text-[9px] text-muted" aria-label="Following">★</span>}
    </span>
  )
}

function Result({ game }: { game: Game }) {
  const cls = 'font-mono text-[12.5px] whitespace-nowrap text-right sm:text-left'
  if (game.state === 'pre') {
    const odd = /postponed|canceled|delayed/i.test(game.detail)
    return <span className={clsx(cls, 'text-fg-2')}>{odd ? game.shortDetail : game.timeTBD ? 'TBD' : time(game.date)}</span>
  }
  const [win, lose] = Number(game.home.score) >= Number(game.away.score) ? [game.home, game.away] : [game.away, game.home]
  const score = `${win.abbr} ${win.score}, ${lose.abbr} ${lose.score}`
  if (game.state === 'in')
    return (
      <span className={clsx(cls, 'flex flex-col sm:flex-row sm:gap-2')}>
        <span className="text-live">{game.shortDetail.replace(/ - /, ' · ')}</span>
        <span className="text-fg">{score}</span>
      </span>
    )
  const extra = game.shortDetail.replace(/^Final\/?/, '')
  return (
    <span className={clsx(cls, 'text-fg')}>
      {score}
      {extra && <span className="ml-1.5 text-faint">{extra}</span>}
    </span>
  )
}
