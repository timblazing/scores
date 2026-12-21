import clsx from 'clsx'
import { CalendarDays, ChevronLeft, ListOrdered, Search, Settings, Trophy } from 'lucide-react'
import { useEffect } from 'react'
import { NavLink, Outlet, useLocation, useMatches } from 'react-router'
import { SearchDialog, SearchTrigger } from './Search'

/** Phone tab bar. */
const TABS = [
  { to: '/', label: 'Scores', icon: CalendarDays, end: true },
  { to: '/fantasy', label: 'Fantasy', icon: Trophy },
  { to: '/picks', label: 'Picks', icon: ListOrdered },
  { to: '/search', label: 'Search', icon: Search },
  { to: '/settings', label: 'Settings', icon: Settings },
]

/** Desktop top bar. Search and Settings live on the right. */
const NAV = [
  { to: '/', label: 'Scores', end: true },
  { to: '/standings', label: 'Standings' },
  { to: '/teams', label: 'Teams' },
  { to: '/news', label: 'News' },
  { to: '/fantasy', label: 'Fantasy' },
  { to: '/picks', label: 'Picks' },
]

/** Routes whose page is a split view (list on the left, detail on the right) on desktop. */
export type RouteHandle = { split?: boolean }

export function Layout() {
  const { pathname } = useLocation()
  const matches = useMatches()
  const split = (matches[matches.length - 1]?.handle as RouteHandle | undefined)?.split
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <div className="min-h-dvh">
      <div className="fixed inset-x-0 top-0 z-50 h-[env(safe-area-inset-top)] bg-bg" aria-hidden />
      <header className="sticky top-0 z-40 hidden h-[52px] items-center gap-7 border-b border-line bg-sidebar px-5 lg:flex">
        <NavLink to="/" className="flex items-center gap-2.5 text-[15px] font-semibold">
          <img src="/icon.svg" alt="" className="size-6 rounded-md outline outline-line-strong" />
          Scores
        </NavLink>
        <nav className="flex gap-1 text-[14px]">
          {NAV.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                clsx('rounded-lg px-2.5 py-1.5 transition-colors', isActive ? 'bg-raised text-fg' : 'text-muted hover:text-fg')
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <SearchTrigger shortcut label="Search teams and players" className="!h-[34px] w-[280px] !text-[13px]" />
          <NavLink
            to="/settings"
            aria-label="Settings"
            className={({ isActive }) => clsx('btn grid size-8 place-items-center rounded-lg', isActive ? 'text-fg' : 'text-muted hover:text-fg')}
          >
            <Settings size={16} strokeWidth={1.75} />
          </NavLink>
        </div>
      </header>
      <main
        className={clsx(
          'pt-safe pb-[calc(76px+env(safe-area-inset-bottom))] lg:pt-0',
          split ? 'lg:pb-0' : 'mx-auto max-w-5xl lg:px-8 lg:pb-16',
        )}
      >
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-sidebar/85 pb-safe backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-lg">
          {TABS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                clsx('flex flex-1 flex-col items-center gap-1 pt-2.5 pb-2 text-[11px] font-medium', isActive ? 'text-fg' : 'text-dim')
              }
            >
              <Icon size={22} strokeWidth={1.75} />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
      <SearchDialog />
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
    <div className="lg:grid lg:h-[calc(100dvh-52px)] lg:grid-cols-[384px_1fr]">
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
