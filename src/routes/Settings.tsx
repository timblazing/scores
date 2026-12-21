import { Link } from 'react-router'
import { PageHeader, Switch } from '@/components/ui'
import { LEAGUE_IDS, LEAGUES, type LeagueId } from '@/lib/espn'
import { toggleFavorite, useFavorites } from '@/lib/favorites'
import { toggleLeague, useSettings } from '@/lib/settings'

export function SettingsPage() {
  const s = useSettings()
  const { favs } = useFavorites()
  return (
    <>
      <PageHeader title="Settings" />
      <div className="max-w-2xl space-y-8 px-4 lg:px-0">
        <section>
          <h2 className="mb-3 text-[13px] font-medium text-muted">Leagues</h2>
          <div className="divide-y divide-line rounded-card border border-line bg-surface shadow-card">
            {LEAGUE_IDS.map((l: LeagueId) => (
              <label
                key={l}
                className="flex min-h-12 items-center justify-between px-4"
              >
                <span>{LEAGUES[l].name}</span>
                <Switch
                  checked={s.leagues.includes(l)}
                  disabled={s.leagues.length === 1 && s.leagues.includes(l)}
                  onChange={() => toggleLeague(l)}
                  label={`Follow ${LEAGUES[l].name}`}
                />
              </label>
            ))}
          </div>
          <p className="mt-2 text-sm text-muted">
            Home shows the leagues you follow.
          </p>
        </section>
        <section>
          <h2 className="mb-3 text-[13px] font-medium text-muted">Following</h2>
          <div className="rounded-card border border-line bg-surface shadow-card">
            {favs.length ? (
              favs.map((f) => (
                <div
                  key={`${f.league}:${f.id}`}
                  className="flex items-center justify-between border-b border-line px-4 py-3 last:border-0"
                >
                  <span>{f.name}</span>
                  <button
                    className="text-sm text-muted hover:text-fg"
                    onClick={() => toggleFavorite(f)}
                  >
                    Unfollow
                  </button>
                </div>
              ))
            ) : (
              <p className="p-4 text-sm text-muted">
                No teams followed yet.{' '}
                <Link className="underline" to="/nfl/teams">
                  Browse teams
                </Link>
              </p>
            )}
          </div>
        </section>
      </div>
    </>
  )
}
