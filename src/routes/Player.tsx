import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Back } from '@/components/Layout'
import { LeadCell, LeadHeading, StatCells, StatTable } from '@/components/StatTable'
import { Card, Empty, ErrorState, Loading, Logo, Tabs, Watermark } from '@/components/ui'
import { getAthlete, getAthleteGamelog, getAthleteOverview, headshot, teamLogo, type LeagueId } from '@/lib/espn'
import { ago, monthDay, readable } from '@/lib/format'

type Any = any
type Tab = 'overview' | 'log' | 'news'

export function PlayerPage() {
  const { league, id } = useParams() as { league: LeagueId; id: string }
  const athlete = useQuery({ queryKey: ['athlete', league, id], queryFn: () => getAthlete(league, id), staleTime: 10 * 60_000 })
  const overview = useQuery({ queryKey: ['athlete-ov', league, id], queryFn: () => getAthleteOverview(league, id), staleTime: 5 * 60_000 })
  const [tab, setTab] = useState<Tab>('overview')

  if (athlete.isPending) return <div className="p-4 lg:px-0"><Loading /></div>
  if (athlete.isError) return <div className="p-4 lg:px-0"><ErrorState error={athlete.error} retry={athlete.refetch} /></div>

  const a = athlete.data
  const color = readable(a.team?.color ? `#${a.team.color}` : '#333333')
  const bio = [
    ['Height/weight', [a.displayHeight, a.displayWeight].filter(Boolean).join(', ')],
    ['Born', a.displayDOB ? `${a.displayDOB}${a.age ? ` (${a.age})` : ''}` : undefined],
    ['College', a.college?.name],
    ['Draft', a.displayDraft],
    ['Experience', a.displayExperience],
  ].filter(([, v]) => v)
  const injury = a.injuries?.[0]

  return (
    <div>
      <header className="relative overflow-hidden lg:mt-4 lg:rounded-card lg:border lg:border-line" style={{ background: `linear-gradient(160deg, color-mix(in srgb, ${color} 45%, var(--color-panel)) 0%, var(--color-panel) 75%)` }}>
        <Watermark src={a.team && teamLogo(league, a.team.abbreviation, 400, a.team.id)} />
        <div className="relative px-3 pt-3">
          <Back />
        </div>
        <div className="relative flex items-end gap-2 px-4">
          <img src={headshot(league, id, 180)} alt={a.displayName} className="h-40 w-auto shrink-0 object-contain sm:h-48" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
          <div className="min-w-0 pb-5">
            <div className="text-[15px] leading-tight text-ink/80">{a.firstName}</div>
            <h1 className="font-display text-[28px] leading-none font-medium tracking-display">{a.lastName}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] text-ink/70">
              {a.team && (
                <Link to={`/${league}/team/${a.team.id}`} className="flex items-center gap-1.5 font-medium text-ink">
                  <Logo src={teamLogo(league, a.team.abbreviation, 40, a.team.id)} alt="" size={18} />
                  {a.team.abbreviation}
                </Link>
              )}
              <span className="whitespace-nowrap">{[a.jersey && `#${a.jersey}`, a.position?.displayName ?? a.position?.abbreviation].filter(Boolean).join(' · ')}</span>
            </div>
            {injury && (
              <div className="mt-1.5 text-[12px] font-medium text-bad">
                {injury.status}
                {injury.details?.type ? ` · ${injury.details.type}` : ''}
              </div>
            )}
          </div>
        </div>
      </header>
      <div className="sticky top-bar z-30 mb-3 bg-ground/85 backdrop-blur-xl">
        <Tabs
          value={tab}
          onChange={setTab}
          options={[
            { value: 'overview', label: 'Overview' },
            { value: 'log', label: 'Game log' },
            { value: 'news', label: 'News' },
          ]}
        />
      </div>
      <div className="space-y-3 px-3 lg:px-0">
        {tab === 'overview' && (
          <>
            {overview.isPending && <Loading rows={2} />}
            {overview.data?.statistics && <StatSplits stats={overview.data.statistics} />}
            <Card title="Bio">
              <dl className="divide-y divide-line px-4 pb-2 text-[14px]">
                {bio.map(([k, v]) => (
                  <div key={k} className="flex gap-4 py-2.5">
                    <dt className="w-28 shrink-0 text-ink-soft">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          </>
        )}
        {tab === 'log' && <GameLog league={league} id={id} />}
        {tab === 'news' && <PlayerNews news={overview.data?.news} />}
      </div>
    </div>
  )
}

function StatSplits({ stats }: { stats: Any }) {
  const labels: string[] = stats.labels ?? []
  const splits: Any[] = (stats.splits ?? []).filter((s: Any) => s.displayName !== 'Projected')
  if (!splits.length) return null
  return (
    <Card title={stats.displayName ?? 'Stats'}>
      <div className="grid grid-cols-4 gap-2 px-4 pb-3">
        {pickKeyStats(labels).map((i) => (
          <div key={i} className="rounded-card bg-selected px-2 py-2.5 text-center">
            <div className="score text-[26px]">{splits[0].stats[i]}</div>
            <div className="mt-1 text-[11px] text-ink-soft">{labels[i]}</div>
          </div>
        ))}
      </div>
      <StatTable labels={labels} lead={<LeadHeading />}>
        {splits.map((s) => (
          <tr key={s.displayName} className="border-t border-line">
            <LeadCell className="pr-3 font-medium whitespace-nowrap">{s.displayName}</LeadCell>
            <StatCells values={s.stats} />
          </tr>
        ))}
      </StatTable>
    </Card>
  )
}

const PREFERRED = ['PTS', 'REB', 'AST', 'FG%', 'YDS', 'TD', 'REC', 'INT', 'RTG', 'CAR', 'TOT', 'SACK']

/** Up to four stat columns worth showing big, as indexes into `labels`. */
const pickKeyStats = (labels: string[]) =>
  PREFERRED.map((l) => labels.indexOf(l))
    .filter((i) => i >= 0)
    .slice(0, 4)

function GameLog({ league, id }: { league: LeagueId; id: string }) {
  const q = useQuery({ queryKey: ['gamelog', league, id], queryFn: () => getAthleteGamelog(league, id), staleTime: 5 * 60_000 })
  if (q.isPending) return <Loading rows={6} />
  if (q.isError) return <ErrorState error={q.error} retry={q.refetch} />
  const d = q.data
  const seasons: Any[] = d.seasonTypes ?? []
  if (!seasons.length) return <Empty>No games played yet.</Empty>

  return (
    <>
      {seasons.map((st) => {
        const rows = (st.categories ?? []).filter((c: Any) => c.type === 'event').flatMap((c: Any) => c.events ?? [])
        if (!rows.length) return null
        return (
          <Card key={st.displayName} title={st.displayName}>
            <StatTable
              labels={d.labels ?? []}
              lead={
                <>
                  <LeadHeading>Game</LeadHeading>
                  <th className="px-2 py-1.5 text-left font-normal">Result</th>
                </>
              }
            >
              {rows.map((r: Any) => (
                <GameRow key={r.eventId} league={league} id={r.eventId} event={d.events?.[r.eventId] ?? {}} stats={r.stats} />
              ))}
            </StatTable>
          </Card>
        )
      })}
    </>
  )
}

function GameRow({ league, id, event: e, stats }: { league: LeagueId; id: string; event: Any; stats: string[] }) {
  return (
    <tr className="border-t border-line">
      <LeadCell className="pr-2 whitespace-nowrap">
        <Link to={`/${league}/game/${id}`} className="flex items-center gap-1.5">
          <span className="w-10 text-ink-muted tnum">{e.gameDate && monthDay(e.gameDate)}</span>
          <span className="w-3 text-ink-muted">{e.atVs}</span>
          <Logo src={teamLogo(league, e.opponent?.abbreviation, 32, e.opponent?.id)} alt="" size={16} />
          <span className="font-medium">{e.opponent?.abbreviation}</span>
        </Link>
      </LeadCell>
      <td className="px-2 py-2 whitespace-nowrap tnum">
        <span className={clsx('mr-1 font-semibold', e.gameResult === 'W' ? 'text-good' : 'text-bad')}>{e.gameResult}</span>
        {e.score}
      </td>
      <StatCells values={stats} />
    </tr>
  )
}

function PlayerNews({ news }: { news?: Any[] }) {
  if (!news?.length) return <Empty>No recent stories.</Empty>
  return (
    <Card>
      <ul className="divide-y divide-line">
        {news.map((n) => (
          <li key={n.id ?? n.headline}>
            <a href={n.links?.web?.href} target="_blank" rel="noreferrer" className="flex gap-3 px-4 py-3 hover:bg-selected/60">
              {n.images?.[0]?.url && <img src={n.images[0].url} alt="" loading="lazy" className="aspect-video w-28 shrink-0 rounded-control object-cover" />}
              <div className="min-w-0">
                <div className="text-[14px] leading-snug font-medium">{n.headline}</div>
                {n.published && <div className="mt-1 text-[12px] text-ink-muted">{ago(n.published)}</div>}
              </div>
            </a>
          </li>
        ))}
      </ul>
    </Card>
  )
}
