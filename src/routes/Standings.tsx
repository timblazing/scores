import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { useState } from 'react'
import { Link } from 'react-router'
import { SplitView } from '@/components/Layout'
import { Card, ErrorState, Loading, Logo, PageHeader, Segmented } from '@/components/ui'
import { getStandings, LEAGUE_IDS, LEAGUES, type LeagueId, type StandingGroup, type StandingRow } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { useLeagueParam } from '@/lib/useLeague'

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
  const [league, setLeague] = useLeagueParam()
  const q = useQuery({ queryKey: ['standings', league], queryFn: () => getStandings(league), staleTime: 5 * 60_000 })
  const [conf, setConf] = useState(0)
  const [view, setView] = useState<View>('divisions')
  const c = q.data?.[conf]
  const seeded = !!c && c.groups.length > 1 && c.groups.some((g) => g.rows.some((r) => r.stats.playoffSeed))
  const shown: View = seeded ? view : 'divisions'

  const controls = (
    <div className="space-y-2.5">
      <LeagueToggle league={league} onChange={(l) => (setLeague(l), setConf(0))} />
      {q.data && q.data.length > 1 && (
        <Segmented className="no-scrollbar w-full overflow-x-auto" value={String(conf)} onChange={(v) => setConf(Number(v))} options={q.data.map((c, i) => ({ value: String(i), label: c.short }))} />
      )}
    </div>
  )

  const list = (
    <div className="px-4 pt-4">
      {controls}
      {seeded && (
        <>
          <h2 className="px-1 pt-5 pb-1.5 text-[12px] font-medium text-faint">View</h2>
          {(['divisions', 'seeds'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={clsx('flex w-full items-center rounded-lg px-3 py-2 text-left text-[14px]', shown === v ? 'bg-raised text-fg shadow-thumb' : 'text-muted hover:bg-hover hover:text-fg')}
            >
              {v === 'divisions' ? 'By division' : 'Conference seeds'}
            </button>
          ))}
        </>
      )}
      {c && c.groups.length > 1 && (
        <>
          <h2 className="px-1 pt-5 pb-1.5 text-[12px] font-medium text-faint">Leaders</h2>
          {c.groups.map((g) => {
            const top = g.rows[0]
            return (
              <button
                key={g.name}
                onClick={() => {
                  setView('divisions')
                  requestAnimationFrame(() => document.getElementById(anchor(g.name))?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[14px] text-fg-2 hover:bg-hover hover:text-fg"
              >
                <span className="min-w-0 flex-1 truncate">{g.name.replace(c.name, '').trim() || g.name}</span>
                {top && <Logo src={top.team.logo} alt={top.team.abbr} size={18} />}
                {top && <span className="w-12 text-right font-mono text-[12px] text-faint">{record(top, league)}</span>}
              </button>
            )
          })}
        </>
      )}
    </div>
  )

  const detail = (
    <div className="lg:px-6 lg:py-6 xl:px-9">
      <div className="lg:hidden">
        <PageHeader title="Standings" />
      </div>
      <div className="space-y-4 px-3 lg:px-0">
        <div className="lg:hidden">{controls}</div>
        {q.isPending && <Loading rows={6} />}
        {q.isError && <ErrorState error={q.error} retry={q.refetch} />}
        {c && (
          <>
            <div className="hidden items-baseline gap-3 lg:flex">
              <h1 className="text-[22px] font-semibold tracking-[-0.02em]">{c.name}</h1>
              <span className="text-[13px] text-faint">{shown === 'seeds' ? 'Conference seeds' : `${LEAGUES[league].name} standings`}</span>
            </div>
            {shown === 'seeds' ? <Seeds conf={c} league={league} /> : <Conference conf={c} league={league} />}
          </>
        )}
      </div>
    </div>
  )

  return <SplitView list={list} detail={detail} mobile="detail" />
}

const anchor = (name: string) => `div-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
const record = (r: StandingRow, league: LeagueId) =>
  league === 'cfb' ? (r.stats.overall ?? '') : [r.stats.wins, r.stats.losses, Number(r.stats.ties) ? r.stats.ties : null].filter((x) => x != null).join('-')

export function LeagueToggle({ league, onChange, className = 'w-full' }: { league: LeagueId; onChange: (l: LeagueId) => void; className?: string }) {
  return (
    <Segmented
      className={className}
      value={league}
      onChange={onChange}
      options={LEAGUE_IDS.map((l) => ({ value: l, label: LEAGUES[l].name }))}
    />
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
    <>
      {conf.groups.map((g) => (
        <Card key={g.name} title={conf.groups.length > 1 ? g.name : undefined}>
          <div id={anchor(g.name)} className="scroll-mt-24" />
          <Table rows={g.rows} league={league} cut={league === 'nba' ? 6 : undefined} />
        </Card>
      ))}
    </>
  )
}

function Table({ rows, league, cut }: { rows: StandingRow[]; league: LeagueId; cut?: number }) {
  const { isFav } = useFavorites()
  const cols = COLS[league]
  const table = (
    <div className="no-scrollbar overflow-x-auto pb-1.5">
      <table className="w-full text-[14px]">
        <thead>
          <tr className="font-mono text-[11px] text-faint">
            <th className="py-2 pl-4 text-left font-normal">Team</th>
            {cols.map((c) => (
              <th key={c.key} className={clsx('w-14 px-2 py-2 text-right font-normal last:w-16 last:pr-4', c.wide && 'hidden sm:table-cell')}>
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
              <tr key={r.team.id} className={clsx('border-t hover:bg-hover', line ? 'border-dashed border-[#4a4a4a]' : 'border-line')}>
                <td className="py-2 pl-4">
                  <Link to={`/${league}/team/${r.team.id}`} className="flex items-center gap-2.5">
                    <span className="w-4 text-right font-mono text-[11px] text-faint">{i + 1}</span>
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
                      'px-2 py-2 text-right font-mono text-[13px] whitespace-nowrap text-muted last:pr-4',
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
  return cut === 7 ? <Card>{table}</Card> : table
}
