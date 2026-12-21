import { Link } from 'react-router'
import { useState } from 'react'
import { PageHeader, Switch } from '@/components/ui'
import { LEAGUE_IDS, LEAGUES, type LeagueId } from '@/lib/espn'
import { toggleFavorite, useFavorites } from '@/lib/favorites'
import {
  setSleeper,
  toggleLeague,
  useSettings,
  type SleeperUser,
} from '@/lib/settings'

async function lookup(username: string): Promise<SleeperUser | null> {
  const r = await fetch(
    `https://api.sleeper.app/v1/user/${encodeURIComponent(username)}`,
  )
  if (!r.ok) throw Error()
  const u = await r.json()
  return u?.user_id
    ? {
        userId: u.user_id,
        username: u.username ?? username,
        displayName: u.display_name,
      }
    : null
}
export function SettingsPage() {
  const s = useSettings()
  const { favs } = useFavorites()
  const [name, setName] = useState(s.sleeper?.username ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function save() {
    if (!name.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      const u = await lookup(name.trim().replace(/^@/, ''))
      if (!u) {
        setError('Sleeper username not found.')
        return
      }
      setSleeper(u)
    } catch {
      setError('Sleeper is unavailable. Try again.')
    } finally {
      setBusy(false)
    }
  }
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
            Scores shows the leagues you follow.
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
                <Link className="underline" to="/teams">
                  Browse teams
                </Link>
              </p>
            )}
          </div>
        </section>
        <section>
          <h2 className="mb-3 text-[13px] font-medium text-muted">Fantasy</h2>
          <p className="mb-3 text-sm text-muted">
            Connect your Sleeper username to see your leagues.
          </p>
          <div className="flex gap-2">
            <input
              className="min-w-0 flex-1 rounded-xl border border-line-strong bg-well px-3 py-2.5 shadow-[inset_0_1px_2px_rgba(0,0,0,.3)] placeholder:text-faint"
              aria-label="Sleeper username"
              placeholder="Sleeper username"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && save()}
            />
            <button
              onClick={save}
              disabled={busy || !name.trim()}
              className="btn rounded-xl px-4 text-sm font-medium disabled:opacity-40"
            >
              {busy ? 'Checking…' : 'Save'}
            </button>
          </div>
          {error && (
            <p role="alert" className="mt-2 text-sm text-live">
              {error}
            </p>
          )}
          {s.sleeper && (
            <p className="mt-3 text-sm text-muted">
              Connected as {s.sleeper.displayName ?? s.sleeper.username}{' '}
              <button
                className="ml-2 underline"
                onClick={() => {
                  setSleeper(undefined)
                  setName('')
                }}
              >
                Remove
              </button>
            </p>
          )}
        </section>
        <section className="lg:hidden">
          <h2 className="mb-3 text-[13px] font-medium text-muted">More</h2>
          <div className="flex gap-4 text-sm text-muted">
            {[
              ['Standings', '/standings'],
              ['Teams', '/teams'],
              ['News', '/news'],
            ].map(([label, to]) => (
              <Link key={to} to={to} className="hover:text-fg">
                {label}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}
