import clsx from 'clsx'
import { Link } from 'react-router'
import { LEAGUE_IDS, LEAGUES } from '@/lib/espn'
import { openSearch } from '@/lib/search'
import { Icon, Mark } from './Icon'

const navLink = (on: boolean) => clsx('border-b-2 pt-[5px] pb-[3px]', on ? 'border-ink' : 'border-transparent hover:border-ink')

/** On the solid part of the sky, with no background of its own. Phones reach Today through the wordmark. */
export function SiteHeader({ pathname }: { pathname: string }) {
  const sport = pathname.split('/')[1]
  return (
    <header className="page flex h-[54px] items-center lg:h-[76px]">
      <Link to="/" aria-label="Scores, today’s games" className="display flex items-center gap-2 text-section lg:gap-[9px] lg:text-[32px]">
        <Mark />
        <span className="max-[359px]:hidden">Scores</span>
      </Link>
      <nav aria-label="Sports" className="ml-5 flex gap-4 text-body font-semibold lg:ml-9 lg:gap-[26px] lg:text-tab">
        <Link to="/" aria-current={pathname === '/' ? 'page' : undefined} className={clsx(navLink(pathname === '/'), 'max-lg:hidden')}>
          Today
        </Link>
        {LEAGUE_IDS.map((l) => (
          <Link key={l} to={`/${l}`} aria-current={sport === l ? 'page' : undefined} className={navLink(sport === l)}>
            {LEAGUES[l].name}
          </Link>
        ))}
      </nav>
      <div className="-mr-2 ml-auto flex lg:gap-1">
        <button type="button" onClick={openSearch} aria-label="Search" aria-keyshortcuts="/ Meta+K Control+K" title="Search (/)" className="p-2">
          <Icon name="search" />
        </button>
        <Link to="/settings" aria-label="Settings" title="Settings" aria-current={pathname === '/settings' ? 'page' : undefined} className="p-2">
          <Icon name="settings" />
        </Link>
      </div>
    </header>
  )
}
