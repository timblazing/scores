import { useQueries, useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { Link, useSearchParams } from 'react-router'
import { liveClock } from '@/components/GameRow'
import { Empty, ErrorState, Loading, Logo, PeriodStepper } from '@/components/ui'
import { getScoreboard, hasPossession, type Game, type LeagueId, type Side } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { addDays, fromYmd, time, todayYmd, ymd } from '@/lib/format'
import { dayStaleMs } from '@/lib/scoresFeed'
import { useLeague } from '@/lib/sports'
import { currentWeekQuery, WeekNav } from './Scores'

/** A sport's full slate, grouped by day with external date headings and stacked matchup rows. */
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
  return (
    <div className="space-y-6 px-3 pt-4 lg:px-0 lg:pt-6">
      <WeekNav
        league={league}
        week={week}
        seasonType={seasonType}
        onWeek={(w, st) => setParams({ w, st }, { replace: true })}
        onReset={() => setParams({}, { replace: true })}
      />
      {q.isPending && <Loading rows={6} />}
      {q.isError && <ErrorState error={q.error} retry={q.refetch} />}
      {q.data && <Days games={q.data.games} league={league} />}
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
  const start = fromYmd(days[0])
  const end = fromYmd(days[6])
  const sameMonth = start.getMonth() === end.getMonth()
  const range = `${start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString(undefined, sameMonth ? { day: 'numeric' } : { month: 'short', day: 'numeric' })}`
  const failed = results.find((r) => r.isError)
  return (
    <div className="space-y-6 px-3 pt-4 lg:px-0 lg:pt-6">
      <PeriodStepper
        label={range}
        onPrev={() => step(-1)}
        onNext={() => step(1)}
        prevLabel="Previous week"
        nextLabel="Next week"
        reset={!days.includes(today) ? { label: 'This week', onClick: () => setParams({}, { replace: true }) } : undefined}
      />
      {results.some((r) => r.isPending) && <Loading rows={6} />}
      {failed && <ErrorState error={failed.error} retry={() => results.forEach((r) => r.isError && r.refetch())} />}
      {results.every((r) => r.data) && <Days games={results.flatMap((r) => r.data!.games)} league={league} />}
    </div>
  )
}

function Days({ games, league }: { games: Game[]; league: LeagueId }) {
  if (!games.length) return <Empty>No games scheduled.</Empty>
  const days = new Map<string, Game[]>()
  for (const g of [...games].sort((a, b) => a.date.localeCompare(b.date))) {
    const key = ymd(new Date(g.date))
    days.set(key, [...(days.get(key) ?? []), g])
  }
  return (
    <div className="space-y-6">
      {[...days].map(([day, list]) => (
        <section key={day}>
          <h2 className="px-1 pb-2 text-[14px] font-semibold text-fg">
            {fromYmd(day).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </h2>
          <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface shadow-card">
            {list.map((g) => (
              <ScheduleRow key={g.id} game={g} league={league} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function ScheduleRow({ game, league }: { game: Game; league: LeagueId }) {
  const tv = game.broadcast?.split(',')[0]
  return (
    <li>
      <Link
        to={`/${league}/game/${game.id}`}
        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 transition-colors hover:bg-hover sm:grid-cols-[minmax(0,1.35fr)_120px_minmax(0,1fr)]"
      >
        <div className="min-w-0 space-y-1">
          <TeamLine side={game.away} other={game.home} game={game} />
          <TeamLine side={game.home} other={game.away} game={game} />
        </div>
        <div className="flex flex-col items-end gap-0.5 text-right sm:items-center sm:text-center">
          <Status game={game} />
          {tv && <span className="text-[11px] text-faint sm:hidden">{tv}</span>}
        </div>
        <div className="hidden min-w-0 flex-col items-end gap-0.5 text-right sm:flex">
          {tv && <span className="truncate text-[12.5px] text-fg-2">{tv}</span>}
          {game.venue && <span className="max-w-full truncate text-[11.5px] text-faint">{game.venue}</span>}
        </div>
      </Link>
    </li>
  )
}

function TeamLine({ side, other, game }: { side: Side; other: Side; game: Game }) {
  const { isFav } = useFavorites()
  const lost = game.state === 'post' && Number(side.score) !== Number(other.score) && (side.winner === false || Number(side.score) < Number(other.score))
  return (
    <div className={clsx('flex h-[22px] items-center gap-2.5 text-[14px]', lost ? 'text-dim' : 'text-fg')}>
      <Logo src={side.logo} alt="" size={20} className={clsx(lost && 'opacity-60')} />
      <span className="flex min-w-0 items-center gap-1.5">
        {side.rank && <span className="font-mono text-[11px] text-faint">{side.rank}</span>}
        <span className="truncate font-medium">{side.name}</span>
        {isFav(game.league, side.id) && <span className="text-[9px] text-muted" aria-label="Following">★</span>}
        {hasPossession(game, side) && (
          <svg viewBox="0 0 6 8" aria-label="Has possession" className="h-2 w-1.5 shrink-0 fill-fg">
            <path d="M6 4 0 0v8z" />
          </svg>
        )}
      </span>
      {game.state === 'pre' ? (
        <span className="ml-auto font-mono text-[12px] text-faint">{side.record}</span>
      ) : (
        <span className="ml-auto font-mono text-[14px] font-semibold tnum">{side.score ?? '-'}</span>
      )}
    </div>
  )
}

function Status({ game }: { game: Game }) {
  if (game.state === 'in') {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[12.5px] whitespace-nowrap text-live">
        <span className="size-1.5 animate-pulse rounded-full bg-live" />
        {liveClock(game)}
      </span>
    )
  }
  if (game.state === 'post') {
    return <span className="font-mono text-[12.5px] whitespace-nowrap text-muted">{game.shortDetail}</span>
  }
  const odd = /postponed|canceled|delayed/i.test(game.detail)
  return <span className="font-mono text-[12.5px] whitespace-nowrap text-fg-2">{odd ? game.shortDetail : game.timeTBD ? 'TBD' : time(game.date)}</span>
}
