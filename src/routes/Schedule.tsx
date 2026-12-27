import { useQueries } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { GameRow, ScheduleRow } from '@/components/GameRow'
import { useWeek, useWeekChoice, WeekNav } from '@/components/periods'
import { SportPage } from '@/components/SportPage'
import { Empty, ErrorState, Heading, Loading, Stepper } from '@/components/ui'
import { getScoreboard, type Game, type LeagueId } from '@/lib/espn'
import { addDays, dayDate, fromYmd, shortDate, todayYmd, ymd } from '@/lib/format'
import { dayStaleMs } from '@/lib/scoresFeed'
import { useLeague } from '@/lib/sports'
import { useIsDesktop } from '@/lib/useMedia'

/** A sport's full slate under a heading per day. */
export function SchedulePage() {
  const league = useLeague()
  return league === 'nba' ? <DaysSchedule key={league} league={league} /> : <WeekSchedule key={league} league={league} />
}

function WeekSchedule({ league }: { league: LeagueId }) {
  const [choice, setChoice] = useWeekChoice()
  const q = useWeek(league, choice)
  return (
    <SportPage league={league} section="schedule" control={<WeekNav league={league} {...choice} onChange={setChoice} />}>
      {q.isPending && <Loading rows={6} />}
      {q.isError && <ErrorState error={q.error} retry={q.refetch} />}
      {q.data && <Days games={q.data.games} />}
    </SportPage>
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
  const range = `${shortDate(days[0])} – ${start.getMonth() === end.getMonth() ? end.getDate() : shortDate(days[6])}`
  const failed = results.find((r) => r.isError)
  const control = (
    <Stepper
      unit="week"
      label={range}
      onPrev={() => step(-1)}
      onNext={() => step(1)}
      reset={!days.includes(today) ? { label: 'This week', onClick: () => setParams({}, { replace: true }) } : undefined}
    />
  )
  return (
    <SportPage league={league} section="schedule" control={control}>
      {results.some((r) => r.isPending) && <Loading rows={6} />}
      {failed && <ErrorState error={failed.error} retry={() => results.forEach((r) => r.isError && r.refetch())} />}
      {results.every((r) => r.data) && <Days games={results.flatMap((r) => r.data!.games)} />}
    </SportPage>
  )
}

function Days({ games }: { games: Game[] }) {
  const Row = useIsDesktop() ? ScheduleRow : GameRow
  if (!games.length) return <Empty>No games scheduled.</Empty>
  const days = new Map<string, Game[]>()
  for (const g of [...games].sort((a, b) => a.date.localeCompare(b.date))) {
    const key = ymd(new Date(g.date))
    days.set(key, [...(days.get(key) ?? []), g])
  }
  return (
    <div className="-mb-8 gap-x-column md:columns-2">
      {[...days].map(([day, list]) => (
        <section key={day} className="break-inside-avoid pb-8">
          <Heading title={dayDate(fromYmd(day))} />
          <div className="divide-y divide-line">
            {list.map((g) => (
              <Row key={g.id} game={g} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
