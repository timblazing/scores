import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { useState } from 'react'
import { Link } from 'react-router'
import { ErrorState, Loading, Logo, Segmented } from '@/components/ui'
import { getStandings, type LeagueId, type StandingGroup, type StandingRow } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { useLeague } from '@/lib/sports'

const COLS: Record<LeagueId, { key: string; label: string; wide?: boolean }[]> = {
  nfl: [
    { key: 'wins', label: 'W' },
    { key: 'losses', label: 'L' },
    { key: 'ties', label: 'T' },
    { key: 'winPercent', label: 'PCT' },
    { key: 'pointsFor', label: 'PF', wide: true },
    { key: 'pointsAgainst', label: 'PA', wide: true },
    { key: 'differential', label: 'DIFF', wide: true },
    { key: 'vs. Div.', label: 'DIV', wide: true },
    { key: 'streak', label: 'STRK' },
  ],
  cfb: [
    { key: 'vs. Conf.', label: 'CONF' },
    { key: 'overall', label: 'OVR' },
    { key: 'pointsFor', label: 'PF', wide: true },
    { key: 'pointsAgainst', label: 'PA', wide: true },
    { key: 'Home', label: 'HOME', wide: true },
    { key: 'Away', label: 'AWAY', wide: true },
    { key: 'vs AP Top 25', label: 'VS AP', wide: true },
    { key: 'streak', label: 'STRK' },
  ],
  nba: [
    { key: 'wins', label: 'W' },
    { key: 'losses', label: 'L' },
    { key: 'winPercent', label: 'PCT' },
    { key: 'gamesBehind', label: 'GB' },
    { key: 'Home', label: 'HOME', wide: true },
    { key: 'Road', label: 'AWAY', wide: true },
    { key: 'vs. Conf.', label: 'CONF', wide: true },
    { key: 'streak', label: 'STRK' },
  ],
}

type View = 'divisions' | 'seeds'

export function StandingsPage() {
  const league = useLeague()
  return <Standings key={league} league={league} />
}

function Standings({ league }: { league: LeagueId }) {
  const q = useQuery({ queryKey: ['standings', league], queryFn: () => getStandings(league), staleTime: 5 * 60_000 })
  const [conf, setConf] = useState(0)
  const [view, setView] = useState<View>('divisions')
  const c = q.data?.[conf]
  const seeded = !!c && c.groups.length > 1 && c.groups.some((g) => g.rows.some((r) => r.stats.playoffSeed))
  const shown: View = seeded ? view : 'divisions'

  return (
    <div className="space-y-6 px-3 pt-4 lg:px-0 lg:pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {q.data && q.data.length > 1 && (
          <Segmented className="max-sm:w-full" value={String(conf)} onChange={(v) => setConf(Number(v))} options={q.data.map((c, i) => ({ value: String(i), label: c.short }))} />
        )}
        {seeded && (
          <Segmented
            className="max-sm:w-full"
            value={shown}
            onChange={setView}
            options={[
              { value: 'divisions', label: 'Divisions' },
              { value: 'seeds', label: 'Playoff seeds' },
            ]}
          />
        )}
      </div>
      {q.isPending && <Loading rows={6} />}
      {q.isError && <ErrorState error={q.error} retry={q.refetch} />}
      {c && (shown === 'seeds' ? <Seeds conf={c} league={league} /> : <Conference conf={c} league={league} />)}
    </div>
  )
}

function Seeds({ conf, league }: { conf: StandingGroup; league: LeagueId }) {
  const rows = conf.groups
    .flatMap((g) => g.rows)
    .sort((a, b) => Number(a.stats.playoffSeed ?? 99) - Number(b.stats.playoffSeed ?? 99) || Number(b.stats.winPercent ?? 0) - Number(a.stats.winPercent ?? 0))
  return <Table rows={rows} league={league} cut={7} />
}

function Conference({ conf, league }: { conf?: StandingGroup; league: LeagueId }) {
  if (!conf) return null
  return (
    <div className="space-y-8">
      {conf.groups.map((g) => (
        <section key={g.name}>
          {conf.groups.length > 1 && <h2 className="border-b border-line-strong px-1 pb-2 text-[14px] font-semibold text-fg">{g.name}</h2>}
          <Table rows={g.rows} league={league} cut={league === 'nba' ? 6 : undefined} />
        </section>
      ))}
    </div>
  )
}

function Table({ rows, league, cut }: { rows: StandingRow[]; league: LeagueId; cut?: number }) {
  const { isFav } = useFavorites()
  const cols = COLS[league]
  return (
    <div className="no-scrollbar overflow-x-auto">
      <table className="w-full text-[14px]">
        <thead>
          <tr className="border-b border-line font-mono text-[11px] tracking-[0.04em] text-faint uppercase">
            <th className="py-2.5 pl-1 text-left font-normal">Team</th>
            {cols.map((c) => (
              <th key={c.key} className={clsx('w-14 px-2 py-2.5 text-right font-normal last:w-16 last:pr-1', c.wide && 'hidden sm:table-cell')}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const line = cut != null && i === cut
            const diff = Number(r.stats.differential)
            return (
              <tr
                key={r.team.id}
                className={clsx(
                  'border-t transition-colors hover:bg-surface/80 last:border-b last:border-b-line',
                  line ? 'border-dashed border-t-[#4a4a4a]' : 'border-t-line',
                )}
              >
                <td className="py-2.5 pl-1">
                  <Link to={`/${league}/team/${r.team.id}`} className="flex items-center gap-2.5">
                    <span className="w-4 text-right font-mono text-[11px] text-faint tnum">{i + 1}</span>
                    <Logo src={r.team.logo} alt="" size={20} />
                    <span className="font-medium whitespace-nowrap">
                      <span className="sm:hidden">{r.team.abbr}</span>
                      <span className="hidden sm:inline">{r.team.name}</span>
                    </span>
                    {isFav(league, r.team.id) && <span className="text-[9px] text-muted">★</span>}
                    {r.stats.clincher && <span className="rounded bg-win/15 px-1 font-mono text-[10px] text-win">{r.stats.clincher}</span>}
                  </Link>
                </td>
                {cols.map((c) => (
                  <td
                    key={c.key}
                    className={clsx(
                      'px-2 py-2.5 text-right font-mono text-[13px] whitespace-nowrap text-muted tnum last:pr-1',
                      c.wide && 'hidden sm:table-cell',
                      (c.key === 'winPercent' || c.key === 'vs. Conf.') && 'text-fg',
                      c.key === 'differential' && (diff > 0 ? 'text-win' : diff < 0 ? 'text-live' : ''),
                    )}
                  >
                    {r.stats[c.key] ?? '-'}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
