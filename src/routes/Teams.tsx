import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Card, Empty, ErrorState, FavButton, Loading, Logo, PageHeader } from '@/components/ui'
import { getStandings, type LeagueId, type StandingRow } from '@/lib/espn'
import { useLeague } from '@/lib/sports'

/** One sport's teams, grouped the way its standings are: by division, or by conference in college. */
export function TeamsPage() {
  const league = useLeague()
  return <Teams key={league} league={league} />
}

function Teams({ league }: { league: LeagueId }) {
  const q = useQuery({ queryKey: ['standings', league], queryFn: () => getStandings(league), staleTime: 10 * 60_000 })
  const [term, setTerm] = useState('')
  const t = term.trim().toLowerCase()
  const match = (r: StandingRow) => !t || [r.team.displayName, r.team.abbr, r.team.name].some((s) => s?.toLowerCase().includes(t))
  const groups = (q.data ?? [])
    .flatMap((conf) =>
      conf.groups.map((g) => ({
        key: conf.name + g.name,
        // A division name already carries its conference ("AFC East"); a college conference has no divisions here.
        title: g.name,
        rows: [...g.rows].sort((a, b) => a.team.displayName.localeCompare(b.team.displayName)).filter(match),
      })),
    )
    .filter((g) => g.rows.length)

  return (
    <div>
      <PageHeader title="Teams">
        <label className="flex h-9 w-full items-center gap-2 rounded-lg border border-line-strong bg-well px-3 sm:w-60">
          <Search size={15} className="text-faint" />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Filter teams"
            aria-label="Filter teams"
            className="w-full bg-transparent text-[13px] outline-none placeholder:text-faint"
            type="search"
            autoComplete="off"
          />
        </label>
      </PageHeader>
      <div className="px-3 lg:px-0">
        {q.isPending && <Loading rows={6} />}
        {q.isError && <ErrorState error={q.error} retry={q.refetch} />}
        {q.data && !groups.length && <Empty>No teams match "{term}".</Empty>}
        <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((g) => (
            <Card key={g.key} title={g.title}>
              <ul className="divide-y divide-line border-t border-line">
                {g.rows.map((r) => (
                  <li key={r.team.id} className="flex items-center">
                    <Link to={`/${league}/team/${r.team.id}`} className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-4 transition-colors hover:text-fg">
                      <Logo src={r.team.logo} alt="" size={24} />
                      <span className="truncate text-[14px] font-medium">{r.team.displayName}</span>
                    </Link>
                    <FavButton fav={{ league, id: r.team.id, abbr: r.team.abbr, name: r.team.displayName }} size={16} className="mr-2" />
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
