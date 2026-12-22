import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { getScoreboard, type LeagueId, type Scoreboard } from '@/lib/espn'
import { addDays, fromYmd, todayYmd, ymd } from '@/lib/format'
import { PeriodStepper } from './ui'

/** A chosen football week, from the URL's `w` and `st`. No week means the current one. */
export interface WeekChoice {
  week: string | null
  seasonType: string | null
}

export function useWeekChoice() {
  const [params, setParams] = useSearchParams()
  const choice: WeekChoice = { week: params.get('w'), seasonType: params.get('st') }
  const setChoice = ({ week, seasonType }: WeekChoice) => setParams(week && seasonType ? { w: week, st: seasonType } : {}, { replace: true })
  return [choice, setChoice] as const
}

const refetchInterval = (q: { state: { data?: Scoreboard } }) => (q.state.data?.games.some((g) => g.state === 'in') ? 15_000 : 60_000)

/** The current week's games. ESPN sends the season's list of weeks with them. */
const useCurrentWeek = (league: LeagueId) =>
  useQuery({ queryKey: ['sb', league, 'current'], queryFn: () => getScoreboard(league), refetchInterval })

/** The chosen week's games. */
export function useWeek(league: LeagueId, { week, seasonType }: WeekChoice) {
  const current = useCurrentWeek(league)
  const year = current.data?.year
  const chosen = useQuery({
    queryKey: ['sb', league, week, seasonType, year],
    queryFn: () => getScoreboard(league, { week: week!, seasonType: seasonType ?? '2', year }),
    enabled: !!week && !!current.data,
    refetchInterval,
  })
  // A chosen week waits on the current one for its year, so that call's error is this one's too.
  return week && !current.isError ? chosen : current
}

const PRESEASON = '1'
const OFFSEASON = '4'

export function WeekNav({ league, week, seasonType, onChange }: WeekChoice & { league: LeagueId; onChange: (next: WeekChoice) => void }) {
  const { data, isPending } = useCurrentWeek(league)
  const weeks = (data?.weeks ?? []).filter((w) => w.seasonType !== PRESEASON && w.seasonType !== OFFSEASON)
  const currentWeek = String(data?.week ?? '')
  const currentType = String(data?.seasonType ?? '2')
  const activeWeek = week ?? currentWeek
  const activeType = seasonType ?? currentType
  const at = weeks.findIndex((w) => w.week === activeWeek && w.seasonType === activeType)
  const away = !!currentWeek && (activeWeek !== currentWeek || activeType !== currentType)
  const go = (i: number) => onChange({ week: weeks[i].week, seasonType: weeks[i].seasonType })

  return (
    <PeriodStepper
      label={weeks[at]?.label ?? (isPending ? 'Loading…' : 'This week')}
      onPrev={() => go(at - 1)}
      onNext={() => go(at + 1)}
      canPrev={at > 0}
      canNext={at >= 0 && at < weeks.length - 1}
      prevLabel="Previous week"
      nextLabel="Next week"
      reset={away ? { label: 'This week', onClick: () => onChange({ week: null, seasonType: null }) } : undefined}
    />
  )
}

export function DayNav({ value, onChange }: { value: string; onChange: (date: string) => void }) {
  const step = (n: number) => onChange(ymd(addDays(fromYmd(value), n)))
  const today = todayYmd()
  return (
    <PeriodStepper
      label={fromYmd(value).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
      onPrev={() => step(-1)}
      onNext={() => step(1)}
      prevLabel="Previous day"
      nextLabel="Next day"
      reset={value !== today ? { label: 'Today', onClick: () => onChange(today) } : undefined}
    />
  )
}
