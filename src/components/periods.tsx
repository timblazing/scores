import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { getScoreboard, type LeagueId } from '@/lib/espn'
import { addDays, dayDate, fromYmd, todayYmd, ymd } from '@/lib/format'
import { boardRefetchMs, useCurrentBoard } from '@/lib/topGame'
import { Stepper } from './ui'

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

/** The chosen week's games. */
export function useWeek(league: LeagueId, { week, seasonType }: WeekChoice) {
  const current = useCurrentBoard(league)
  const year = current.data?.year
  const chosen = useQuery({
    queryKey: ['sb', league, week, seasonType, year],
    queryFn: () => getScoreboard(league, { week: week!, seasonType: seasonType ?? '2', year }),
    enabled: !!week && !!current.data,
    refetchInterval: boardRefetchMs,
  })
  // A chosen week waits on the current one for its year, so that call's error is this one's too.
  return week && !current.isError ? chosen : current
}

const PRESEASON = '1'
const OFFSEASON = '4'

export function WeekNav({ league, week, seasonType, onChange }: WeekChoice & { league: LeagueId; onChange: (next: WeekChoice) => void }) {
  const { data, isPending } = useCurrentBoard(league)
  const weeks = (data?.weeks ?? []).filter((w) => w.seasonType !== PRESEASON && w.seasonType !== OFFSEASON)
  const currentWeek = String(data?.week ?? '')
  const currentType = String(data?.seasonType ?? '2')
  const activeWeek = week ?? currentWeek
  const activeType = seasonType ?? currentType
  const at = weeks.findIndex((w) => w.week === activeWeek && w.seasonType === activeType)
  const away = !!currentWeek && (activeWeek !== currentWeek || activeType !== currentType)
  const go = (i: number) => onChange({ week: weeks[i].week, seasonType: weeks[i].seasonType })

  return (
    <Stepper
      unit="week"
      label={weeks[at]?.label ?? (isPending ? 'Loading' : 'This week')}
      onPrev={() => go(at - 1)}
      onNext={() => go(at + 1)}
      canPrev={at > 0}
      canNext={at >= 0 && at < weeks.length - 1}
      reset={away ? { label: 'This week', onClick: () => onChange({ week: null, seasonType: null }) } : undefined}
    />
  )
}

export function DayNav({ value, onChange }: { value: string; onChange: (date: string) => void }) {
  const step = (n: number) => onChange(ymd(addDays(fromYmd(value), n)))
  const today = value === todayYmd()
  return (
    <Stepper
      unit="day"
      label={today ? 'Today' : dayDate(fromYmd(value))}
      onPrev={() => step(-1)}
      onNext={() => step(1)}
      reset={today ? undefined : { label: 'Today', onClick: () => onChange(todayYmd()) }}
    />
  )
}
