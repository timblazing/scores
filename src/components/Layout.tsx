import clsx from 'clsx'
import { ChevronLeft, Search, Settings } from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { LEAGUE_IDS, type LeagueId } from '@/lib/espn'
import { SECTIONS, sectionPath, SPORT_NAMES, useSport, type Section } from '@/lib/sports'
import { openSearch, SearchDialog } from './Search'

export type { RouteHandle } from '@/lib/sports'

export function Layout() {
  const { pathname } = useLocation()
  const { league, section, split } = useSport()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <div className="min-h-dvh pt-safe">
      <div className="fixed inset-x-0 top-0 z-50 h-[env(safe-area-inset-top)] bg-bg" aria-hidden />
      <TopBar league={league} />
      <main className={clsx('pb-[calc(32px+env(safe-area-inset-bottom))]', split ? 'lg:pb-0' : 'mx-auto max-w-5xl lg:px-8 lg:pb-16')}>
        {league && section && <SportHeader league={league} section={section} />}
        <Outlet />
      </main>
      <SearchDialog />
    </div>
  )
}

const iconButton = 'grid size-9 place-items-center rounded-lg transition-colors hover:bg-hover lg:size-8'

function ScoreboardMark({ className }: { className?: string }) {
  return (
    <svg viewBox="80 -880 800 720" fill="currentColor" aria-hidden className={className}>
      <path
        fillRule="evenodd"
        d="M140-160q-24 0-42-18t-18-42v-520q0-24 18-42t42-18h150v-50q0-13 8.5-21.5T320-880q13 0 21.5 8.5T350-850v50h260v-50q0-13 8.5-21.5T640-880q13 0 21.5 8.5T670-850v50h150q24 0 42 18t18 42v520q0 24-18 42t-42 18H140Zm361.5-371.5Q510-540 510-553t-8.5-21.5Q493-583 480-583t-21.5 8.5Q450-566 450-553t8.5 21.5Q467-523 480-523t21.5-8.5Zm0 146Q510-394 510-407t-8.5-21.5Q493-437 480-437t-21.5 8.5Q450-420 450-407t8.5 21.5Q467-377 480-377t21.5-8.5ZM498-677q7-7 7-18t-7-18q-7-7-18-7t-18 7q-7 7-7 18t7 18q7 7 18 7t18-7Zm0 430q7-7 7-18t-7-18q-7-7-18-7t-18 7q-7 7-7 18t7 18q7 7 18 7t18-7ZM608-365h99q14 0 24.5-10.5T742-400v-160q0-14-10.5-24.5T707-595h-99q-14 0-24.5 10.5T573-560v160q0 14 10.5 24.5T608-365Zm15-50h69v-130h-69v130ZM253 -365 h99 q14 0 24.5 -10.5 T387 -400 v-160 q0 -14 -10.5 -24.5 T352 -595 h-99 q-14 0 -24.5 10.5 T218 -560 v160 q0 14 10.5 24.5 T253 -365 Zm15 -50 h69 v-130 h-69 v130 Z"
      />
    </svg>
  )
}

function TopBar({ league }: { league?: LeagueId }) {
  return (
    <header className="sticky top-[env(safe-area-inset-top)] z-40 flex h-(--app-bar) items-end bg-bg/85 pb-1 backdrop-blur-md">
      <div className="mx-auto w-full max-w-5xl px-3 lg:px-8">
        <div className="flex h-[46px] items-center gap-1 rounded-card border border-line bg-sidebar/95 px-2.5 shadow-[0_4px_16px_rgb(0_0_0/0.35),inset_0_1px_0_rgb(255_255_255/0.04)] backdrop-blur-xl lg:h-12 lg:gap-7 lg:px-4">
          <Link to="/" aria-label="Scores home" className="flex shrink-0 items-center gap-2 rounded-lg p-1 text-[15px] font-semibold lg:-ml-1">
            <ScoreboardMark className="h-[18px] w-5 shrink-0 text-fg" />
            <span className="hidden lg:inline">Scores</span>
          </Link>
          <nav aria-label="Sports" className="flex gap-0.5 lg:gap-1">
            {LEAGUE_IDS.map((l) => (
              <Link
                key={l}
                to={`/${l}`}
                aria-current={league === l ? 'page' : undefined}
                className={clsx(
                  'flex h-8 items-center rounded-lg px-2.5 text-[14px] font-medium transition-colors',
                  league === l ? 'bg-raised text-fg shadow-thumb' : 'text-muted hover:text-fg',
                )}
              >
                {SPORT_NAMES[l].short}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-0.5">
            <button onClick={openSearch} aria-label="Search" aria-keyshortcuts="Meta+K Control+K" title="Search (⌘K)" className={clsx(iconButton, 'text-muted hover:text-fg')}>
              <Search size={17} strokeWidth={1.9} />
            </button>
            <NavLink to="/settings" aria-label="Settings" title="Settings" className={({ isActive }) => clsx(iconButton, isActive ? 'text-fg' : 'text-muted hover:text-fg')}>
              <Settings size={17} strokeWidth={1.75} />
            </NavLink>
          </div>
        </div>
      </div>
    </header>
  )
}

/** A sport's page: its name and the tabs for its sections, at the top of the content column. */
function SportHeader({ league, section }: { league: LeagueId; section: Section }) {
  return (
    <div className="px-4 pt-3 lg:px-0 lg:pt-8">
      <h1 className="hidden text-[24px] leading-tight font-semibold tracking-[-0.02em] lg:block">{SPORT_NAMES[league].long}</h1>
      <nav aria-label={`${SPORT_NAMES[league].long} sections`} className="no-scrollbar -mx-4 flex gap-5 overflow-x-auto border-b border-line px-4 lg:mx-0 lg:mt-3 lg:gap-6 lg:px-0">
        {SECTIONS.map((s) => (
          <Link
            key={s.slug}
            to={sectionPath(league, s.slug)}
            aria-current={s.slug === section ? 'page' : undefined}
            className={clsx(
              '-mb-px shrink-0 border-b-2 py-2.5 text-[14px] whitespace-nowrap transition-colors',
              s.slug === section ? 'border-fg font-medium text-fg' : 'border-transparent text-muted hover:text-fg',
            )}
          >
            {s.label}
          </Link>
        ))}
      </nav>
    </div>
  )
}

export function Back({ className }: { className?: string }) {
  return (
    <button
      onClick={() => (history.length > 1 ? history.back() : (location.href = '/'))}
      className={clsx('btn grid size-9 place-items-center rounded-full text-fg', className)}
      aria-label="Back"
    >
      <ChevronLeft size={18} strokeWidth={2.25} />
    </button>
  )
}

/**
 * Desktop split view: a fixed-width list pane and a detail pane, each scrolling on its own
 * under the top bar. On phones only `list` renders, unless `mobile` says to show the detail.
 */
export function SplitView({ list, detail, mobile = 'list' }: { list: React.ReactNode; detail: React.ReactNode; mobile?: 'list' | 'detail' }) {
  return (
    <div className="lg:grid lg:h-[calc(100dvh-var(--app-bar))] lg:grid-cols-[384px_1fr]">
      <aside
        className={clsx(
          'thin-scrollbar lg:block lg:overflow-y-auto lg:border-r lg:border-line lg:bg-sidebar lg:pb-6',
          mobile === 'list' ? 'block' : 'hidden',
        )}
      >
        {list}
      </aside>
      <section className={clsx('thin-scrollbar min-w-0 lg:block lg:overflow-y-auto', mobile === 'detail' ? 'block' : 'hidden')}>{detail}</section>
    </div>
  )
}
