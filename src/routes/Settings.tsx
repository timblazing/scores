import { Link } from 'react-router'
import { Logo, PageHeader, Switch } from '@/components/ui'
import { LEAGUE_IDS, LEAGUES, teamLogo, type LeagueId } from '@/lib/espn'
import { toggleFavorite, useFavorites } from '@/lib/favorites'
import { toggleLeague, useSettings } from '@/lib/settings'

export function SettingsPage() {
  const s = useSettings()
  const { favs } = useFavorites()
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Settings" />
      <div className="space-y-8 px-3 lg:px-0">
        <section>
          <h2 className="mb-2 px-1 text-[13px] font-medium text-ink-soft">Leagues on Home</h2>
          <div className="divide-y divide-line rounded-card border border-line bg-panel">
            {LEAGUE_IDS.map((l: LeagueId) => (
              <label key={l} className="flex min-h-12 items-center justify-between gap-4 px-4 text-[14px]">
                <span>{LEAGUES[l].name}</span>
                <Switch
                  checked={s.leagues.includes(l)}
                  disabled={s.leagues.length === 1 && s.leagues.includes(l)}
                  onChange={() => toggleLeague(l)}
                  label={`Show ${LEAGUES[l].name} on Home`}
                />
              </label>
            ))}
          </div>
        </section>
        <section>
          <div className="mb-2 flex items-baseline justify-between px-1">
            <h2 className="text-[13px] font-medium text-ink-soft">Following</h2>
            {favs.length > 0 && <span className="font-mono text-[12px] text-ink-muted">{favs.length}</span>}
          </div>
          <div className="divide-y divide-line rounded-card border border-line bg-panel">
            {favs.length ? (
              favs.map((f) => (
                <div key={`${f.league}:${f.id}`} className="flex min-h-14 items-center gap-3 px-4">
                  <Link to={`/${f.league}/team/${f.id}`} className="flex min-w-0 flex-1 items-center gap-3 py-2.5">
                    <Logo src={teamLogo(f.league, f.abbr, 64, f.id)} alt="" size={28} />
                    <span className="min-w-0">
                      <span className="block truncate text-[14px] font-medium">{f.name}</span>
                      <span className="block font-mono text-[11px] text-ink-muted uppercase">{f.league}</span>
                    </span>
                  </Link>
                  <button className="btn h-8 shrink-0 rounded-control px-3 text-[13px] font-medium text-ink-soft hover:text-ink" onClick={() => toggleFavorite(f)}>
                    Unfollow
                  </button>
                </div>
              ))
            ) : (
              <p className="p-4 text-[14px] text-ink-soft">
                No teams yet.{' '}
                <Link className="text-ink underline underline-offset-2" to="/nfl/standings">
                  Browse standings
                </Link>
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
