import { Link } from 'react-router'
import { PageTop } from '@/components/PageTop'
import { buttonStyle, Empty, Logo, PageTitle, PersonText, personRow, rowLine, Section, Switch } from '@/components/ui'
import { LEAGUE_IDS, LEAGUE_TITLES, teamLogo } from '@/lib/espn'
import { toggleFavorite, useFavorites } from '@/lib/favorites'
import { openSearch } from '@/lib/search'
import { toggleLeague, useSettings } from '@/lib/settings'
import { useFollowingSky } from '@/lib/skies'

export function SettingsPage() {
  const s = useSettings()
  const { favs } = useFavorites()
  return (
    <>
      <PageTop sky={useFollowingSky()}>
        <PageTitle>Settings</PageTitle>
      </PageTop>
      <div className="mt-7 grid items-start gap-x-column gap-y-8 lg:mt-12 lg:grid-cols-2">
        <Section title="Following">
          <div>
            {favs.map((f) => (
              <div key={`${f.league}:${f.id}`} className={personRow}>
                <Link to={`/${f.league}/team/${f.id}`} className="col-span-2 grid grid-cols-subgrid items-center">
                  <Logo src={teamLogo(f.league, f.abbr, 88, f.id)} size={36} className="mx-auto" />
                  <PersonText name={f.name} meta={LEAGUE_TITLES[f.league]} />
                </Link>
                <button type="button" onClick={() => toggleFavorite(f)} aria-label={`Unfollow ${f.name}`} className="font-semibold text-mute hover:text-ink">
                  Unfollow
                </button>
              </div>
            ))}
          </div>
          {!favs.length && <Empty>Their games take the top spot.</Empty>}
          <button type="button" onClick={openSearch} className={`${buttonStyle()} ${favs.length ? 'mt-8' : ''}`}>
            Find a team
          </button>
        </Section>
        <Section title="On Home">
          {LEAGUE_IDS.map((l) => (
            <div key={l} className={`flex h-[54px] items-center justify-between font-semibold ${rowLine}`}>
              {LEAGUE_TITLES[l]}
              <Switch checked={s.leagues.includes(l)} disabled={s.leagues.length === 1 && s.leagues.includes(l)} onChange={() => toggleLeague(l)} label={`Show ${LEAGUE_TITLES[l]} on Home`} />
            </div>
          ))}
        </Section>
      </div>
    </>
  )
}
