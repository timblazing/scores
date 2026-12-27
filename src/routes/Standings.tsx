import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { useState } from 'react'
import { Link } from 'react-router'
import { SportPage } from '@/components/SportPage'
import { ErrorState, FitName, FollowingStar, Heading, Loading, Logo, Tabs } from '@/components/ui'
import { getStandings, sortRows, type LeagueId, type StandingGroup, type StandingRow } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { useLeague } from '@/lib/sports'
import { useIsDesktop } from '@/lib/useMedia'

interface Column {
  label: string
  value: (stats: Record<string, string>) => string | undefined
  /** Desktop only. */
  wide?: boolean
  signed?: boolean
}

const stat =
  (key: string) =>
  (s: Record<string, string>): string | undefined =>
    s[key]

const COLUMNS: Record<LeagueId, Column[]> = {
  nfl: [
    { label: 'W–L', value: (s) => s.overall ?? `${s.wins}-${s.losses}` },
    { label: 'PCT', value: stat('winPercent'), wide: true },
    { label: 'PF', value: stat('pointsFor'), wide: true },
    { label: 'PA', value: stat('pointsAgainst'), wide: true },
    { label: 'DIFF', value: stat('differential'), signed: true },
    { label: 'DIV', value: stat('vs. Div.'), wide: true },
    { label: 'STRK', value: stat('streak') },
  ],
  cfb: [
    { label: 'CONF', value: stat('vs. Conf.') },
    { label: 'ALL', value: stat('overall') },
    { label: 'PF', value: stat('pointsFor'), wide: true },
    { label: 'PA', value: stat('pointsAgainst'), wide: true },
    { label: 'HOME', value: stat('Home'), wide: true },
    { label: 'AWAY', value: stat('Away'), wide: true },
    { label: 'AP 25', value: stat('vs AP Top 25'), wide: true },
    { label: 'STRK', value: stat('streak') },
  ],
  nba: [
    { label: 'W–L', value: (s) => `${s.wins}-${s.losses}` },
    { label: 'PCT', value: stat('winPercent'), wide: true },
    { label: 'GB', value: stat('gamesBehind') },
    { label: 'HOME', value: stat('Home'), wide: true },
    { label: 'AWAY', value: stat('Road'), wide: true },
    { label: 'CONF', value: stat('vs. Conf.'), wide: true },
    { label: 'STRK', value: stat('streak') },
  ],
}

/** Teams above the dashed line: seeds that make the playoffs outright. */
const CUT: Partial<Record<LeagueId, number>> = { nfl: 7, nba: 6 }

type View = 'divisions' | 'seeds'

export function StandingsPage() {
  const league = useLeague()
  return <Standings key={league} league={league} />
}

/** Every conference on desktop; one at a time on phones. */
function Standings({ league }: { league: LeagueId }) {
  const q = useQuery({ queryKey: ['standings', league], queryFn: () => getStandings(league), staleTime: 5 * 60_000 })
  const desktop = useIsDesktop()
  const [conf, setConf] = useState(0)
  const [view, setView] = useState<View>('divisions')
  const conferences = q.data ?? []
  const seeded = league === 'nfl' && conferences.length > 0
  const seeds = seeded && view === 'seeds'
  const shown = desktop ? conferences : conferences.slice(conf, conf + 1)

  const control = (seeded || (!desktop && conferences.length > 1)) && (
    <div className="flex justify-between gap-6">
      {!desktop && conferences.length > 1 && (
        <Tabs label="Conference" className="min-w-0" value={String(conf)} onChange={(v) => setConf(Number(v))} options={conferences.map((c, i) => ({ value: String(i), label: c.short }))} />
      )}
      {seeded && (
        <Tabs
          label="View"
          value={view}
          onChange={setView}
          options={[
            { value: 'divisions', label: 'Divisions' },
            { value: 'seeds', label: desktop ? 'Playoff seeds' : 'Seeds' },
          ]}
        />
      )}
    </div>
  )

  return (
    <SportPage league={league} section="standings" control={control}>
      {q.isPending && <Loading rows={6} />}
      {q.isError && <ErrorState error={q.error} retry={q.refetch} />}
      <div className="-mb-6 gap-x-column xl:columns-2">
        {shown.map((c) => (
          <section key={c.name} className="break-inside-avoid pb-6">
            {desktop && <Heading title={c.short} />}
            <Conference conf={c} league={league} seeds={seeds} />
          </section>
        ))}
      </div>
    </SportPage>
  )
}

function Conference({ conf, league, seeds }: { conf: StandingGroup; league: LeagueId; seeds: boolean }) {
  if (seeds) return <Table label="Seed" rows={sortRows(conf.groups.flatMap((g) => g.rows))} league={league} ranked cut={CUT[league]} />
  if (conf.groups.length === 1) return <Table label="Team" rows={conf.groups[0].rows} league={league} ranked cut={CUT[league]} />
  return conf.groups.map((g) => <Table key={g.name} label={g.name.replace(/^(AFC|NFC) /, '')} rows={g.rows} league={league} />)
}

const ELIMINATED = 'e'

function Table({ label, rows, league, ranked, cut }: { label: string; rows: StandingRow[]; league: LeagueId; ranked?: boolean; cut?: number }) {
  const { isFav } = useFavorites()
  const columns = COLUMNS[league]
  const cell = (c: Column) => clsx('w-14 text-right whitespace-nowrap', columns.length > 7 ? 'lg:w-12' : 'lg:w-13', c.wide && 'max-lg:hidden')
  return (
    <table className="mb-6 w-full table-fixed text-small tnum">
      <thead className="text-mute">
        <tr>
          <th className="pt-3 pb-2 text-left">{label}</th>
          {columns.map((c) => (
            <th key={c.label} className={clsx(cell(c), 'lg:text-caption')}>
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => {
          const out = r.stats.clincher === ELIMINATED
          return (
            <tr key={r.team.id} className={clsx('border-t border-line hover:border-ink', out && 'text-mute', cut === i + 1 && 'border-b-2 border-b-mute [border-bottom-style:dashed]')}>
              <td className="py-[7px]">
                <Link to={`/${league}/team/${r.team.id}`} className="flex items-center gap-2.5">
                  {ranked && <span className="w-4 shrink-0 text-mute">{i + 1}</span>}
                  <Logo src={r.team.logo} className={clsx(out && 'opacity-50')} />
                  <FitName league={league} name={r.team.name} abbr={r.team.abbr} className={clsx(out && 'opacity-50')} />
                  {isFav(league, r.team.id) && <FollowingStar />}
                  {r.stats.clincher && !out && <span className="text-caption text-good">{r.stats.clincher}</span>}
                </Link>
              </td>
              {columns.map((c) => {
                const value = c.value(r.stats) ?? '–'
                return (
                  <td key={c.label} className={clsx(cell(c), c.signed && !out && (Number(value) > 0 ? 'text-good' : Number(value) < 0 && 'text-bad'))}>
                    {value}
                  </td>
                )
              })}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
