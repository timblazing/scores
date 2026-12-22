import { useQueries } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { ScheduleRow } from '@/components/GameRow'
import { useWeek, useWeekChoice, WeekNav } from '@/components/periods'
import { Empty, ErrorState, Loading, PeriodStepper } from '@/components/ui'
import { getScoreboard, type Game, type LeagueId } from '@/lib/espn'
import { addDays, fromYmd, shortDate, todayYmd, ymd } from '@/lib/format'
import { dayStaleMs } from '@/lib/scoresFeed'
import { useLeague } from '@/lib/sports'

const page = 'space-y-6 px-3 pt-5 lg:space-y-10 lg:px-0 lg:pt-8'

/** A sport's full slate, grouped by day: a heading per day over a grid of compact matchup cards (two across on desktop). */
export function SchedulePage() {
  const league = useLeague()
  return league === 'nba' ? <DaysSchedule key={league} league={league} /> : <WeekSchedule key={league} league={league} />
}

function WeekSchedule({ league }: { league: LeagueId }) {
  const [choice, setChoice] = useWeekChoice()
  const q = useWeek(league, choice)
  return (
    <div className={page}>
      <WeekNav league={league} {...choice} onChange={setChoice} />
      {q.isPending && <Loading rows={6} />}
      {q.isError && <ErrorState error={q.error} retry={q.refetch} />}
      {q.data && <Days games={q.data.games} />}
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
  const step = (weeks: number) => setParams({ d: ymd(addDays(monday, weeks * 7)) }, { replace: true })
  const start = fromYmd(days[0])
  const end = fromYmd(days[6])
  const sameMonth = start.getMonth() === end.getMonth()
  const range = `${shortDate(days[0])} – ${sameMonth ? end.getDate() : shortDate(days[6])}`
  const failed = results.find((r) => r.isError)
  return (
    <div className={page}>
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
      {results.every((r) => r.data) && <Days games={results.flatMap((r) => r.data!.games)} />}
    </div>
  )
}

function Days({ games }: { games: Game[] }) {
  if (!games.length) return <Empty>No games scheduled.</Empty>
  const days = new Map<string, Game[]>()
  for (const g of [...games].sort((a, b) => a.date.localeCompare(b.date))) {
    const key = ymd(new Date(g.date))
    days.set(key, [...(days.get(key) ?? []), g])
  }
  return (
    <div className="space-y-10 lg:space-y-12">
      {[...days].map(([day, list]) => (
        <section key={day} className="flex flex-col gap-3 lg:gap-5">
          <h2 className="px-1 font-display text-section leading-heading font-medium tracking-display lg:px-0">
            {fromYmd(day).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </h2>
          <ul className="grid gap-2 lg:grid-cols-2 lg:gap-[15px]">
            {list.map((g) => (
              <li key={g.id}>
                <ScheduleRow game={g} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
