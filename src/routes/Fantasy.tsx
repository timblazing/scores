import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { PageHeader } from '@/components/ui'
import { useSettings } from '@/lib/settings'

const API = 'https://api.sleeper.app/v1'
async function get<T>(path: string): Promise<T> {
  const r = await fetch(`${API}${path}`)
  if (!r.ok) throw Error(`Sleeper returned ${r.status}`)
  return r.json()
}
export function FantasyPage() {
  const { sleeper } = useSettings()
  const state = useQuery({
    queryKey: ['fantasy', 'state'],
    queryFn: () => get<{ season: string; week: number }>('/state/nfl'),
    enabled: !!sleeper,
    staleTime: 300000,
  })
  const leagues = useQuery({
    queryKey: ['fantasy', 'leagues', sleeper?.userId, state.data?.season],
    queryFn: () =>
      get<
        { league_id: string; name: string; season: string; status: string }[]
      >(`/user/${sleeper!.userId}/leagues/nfl/${state.data!.season}`),
    enabled: !!sleeper && !!state.data,
  })
  const [selected, setSelected] = useState('')
  const league = leagues.data?.find(l => l.league_id === selected)?.league_id ?? leagues.data?.[0]?.league_id
  const teams = useQuery({
    queryKey: ['fantasy', 'teams', league],
    queryFn: async () => {
      const [rosters, users] = await Promise.all([
        get<any[]>(`/league/${league}/rosters`),
        get<any[]>(`/league/${league}/users`),
      ])
      return rosters.map((r) => {
        const u = users.find((x) => x.user_id === r.owner_id)
        return {
          id: r.roster_id,
          name:
            u?.metadata?.team_name || u?.display_name || `Team ${r.roster_id}`,
          wins: r.settings?.wins ?? 0,
          losses: r.settings?.losses ?? 0,
          points:
            (r.settings?.fpts ?? 0) + (r.settings?.fpts_decimal ?? 0) / 100,
        }
      })
    },
    enabled: !!league,
  })
  const matchups = useQuery({
    queryKey: ['fantasy', 'matchups', league, state.data?.week],
    queryFn: () => get<any[]>(`/league/${league}/matchups/${state.data!.week}`),
    enabled: !!league && !!state.data,
  })
  return (
    <>
      <PageHeader title="Fantasy" />
      {!sleeper ? (
        <div className="mx-4 rounded-card border border-line bg-surface shadow-card p-5 text-sm text-muted lg:mx-0">
          Connect your Sleeper username in{' '}
          <Link className="text-fg underline" to="/settings">
            Settings
          </Link>{' '}
          to see your leagues.
        </div>
      ) : state.isPending || (!state.isError && leagues.isPending) ? (
        <p className="px-4 text-sm text-muted">Loading Sleeper leagues…</p>
      ) : state.isError || leagues.isError ? (
        <p role="alert" className="px-4 text-sm text-muted">
          Sleeper leagues could not be loaded. Try again later.
        </p>
      ) : !leagues.data?.length ? (
        <p className="px-4 text-sm text-muted">
          No NFL leagues found for {sleeper.username}.
        </p>
      ) : (
        <div className="space-y-5 px-4 lg:px-0">
          <select
            aria-label="Fantasy league"
            className="w-full rounded-xl border border-line-strong bg-well px-3 py-3 shadow-[inset_0_1px_2px_rgba(0,0,0,.3)] placeholder:text-faint"
            value={league}
            onChange={(e) => setSelected(e.target.value)}
          >
            {leagues.data.map((l) => (
              <option key={l.league_id} value={l.league_id}>
                {l.name}
              </option>
            ))}
          </select>
          <section>
            <h2 className="mb-2 text-lg font-semibold">
              Week {state.data?.week} matchups
            </h2>
            {matchups.isPending ? <p className="text-sm text-muted">Loading matchups…</p> : matchups.isError ? (
              <p className="text-sm text-muted">
                Matchups could not be loaded.
              </p>
            ) : (
              <div className="divide-y divide-line rounded-card border border-line bg-surface shadow-card">
                {(matchups.data ?? [])
                  .reduce((a: any[], m: any) => {
                    if (m.matchup_id == null) return a
                    const pair = (matchups.data ?? []).filter(
                      (x: any) => x.matchup_id === m.matchup_id,
                    )
                    if (a.some((x) => x.key === m.matchup_id)) return a
                    a.push({ key: m.matchup_id, pair })
                    return a
                  }, [])
                  .map(({ key, pair }: any) => (
                    <div
                      key={key}
                      className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 px-4 py-3"
                    >
                      {pair.map((m: any) => (
                        <div key={m.roster_id} className="contents">
                          <span className="truncate">
                            {teams.data?.find((t) => t.id === m.roster_id)
                              ?.name ?? `Team ${m.roster_id}`}
                          </span>
                          <span className="tnum text-right font-semibold">
                            {Number(m.custom_points ?? m.points ?? 0).toFixed(
                              2,
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  ))}
              </div>
            )}
          </section>
          {teams.isError ? (
            <p className="text-sm text-muted">
              League standings could not be loaded.
            </p>
          ) : (
            <section>
              <h2 className="mb-2 text-lg font-semibold">Standings</h2>
              <div className="divide-y divide-line rounded-card border border-line bg-surface shadow-card">
                {[...(teams.data ?? [])]
                  .sort((a, b) => b.wins - a.wins || b.points - a.points)
                  .map((t) => (
                    <div key={t.id} className="flex justify-between px-4 py-3">
                      <span>
                        {t.name}{' '}
                        <span className="text-sm text-muted">
                          {t.wins}-{t.losses}
                        </span>
                      </span>
                      <span className="tnum text-sm text-muted">
                        {t.points.toFixed(1)} PF
                      </span>
                    </div>
                  ))}
              </div>
            </section>
          )}
        </div>
      )}
    </>
  )
}
