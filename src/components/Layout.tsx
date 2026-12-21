import clsx from 'clsx'
import { ChevronDown, ChevronLeft, Search, Settings } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { LEAGUE_IDS, type LeagueId } from '@/lib/espn'
import { SECTIONS, SPORT_NAMES, useSport, type Section } from '@/lib/sports'
import { openSearch, SearchDialog, SearchTrigger } from './Search'

export type { RouteHandle } from '@/lib/sports'

export function Layout() {
  const { pathname } = useLocation()
  const { league, section, split } = useSport()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <div className="min-h-dvh pt-safe">
      <div className="fixed inset-x-0 top-0 z-50 h-[env(safe-area-inset-top)] bg-sidebar" aria-hidden />
      <TopBar league={league} section={section} />
      {league && section && <SportNav league={league} section={section} />}
      <main className={clsx('pb-[calc(32px+env(safe-area-inset-bottom))]', split ? 'lg:pb-0' : 'mx-auto max-w-5xl lg:px-8 lg:pb-16')}>
        <Outlet />
      </main>
      <SearchDialog />
    </div>
  )
}

function TopBar({ league, section }: { league?: LeagueId; section?: Section }) {
  return (
    <header className="sticky top-[env(safe-area-inset-top)] z-40 flex h-(--app-bar) items-center gap-1 border-b border-line bg-sidebar/95 px-3 backdrop-blur-xl lg:gap-7 lg:px-5">
      <Link to="/" aria-label="Scores home" className="flex shrink-0 items-center gap-2.5 rounded-lg p-1 text-[15px] font-semibold lg:-ml-1">
        <img src="/icon.svg" alt="" className="size-6 rounded-md outline outline-line-strong" />
        <span className="hidden lg:inline">Scores</span>
      </Link>
      <nav aria-label="Sports" className="flex gap-0.5 lg:gap-1">
        {LEAGUE_IDS.map((l) => (
          <SportMenu key={l} league={l} active={league === l} section={section} />
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-1.5 lg:gap-2">
        <SearchTrigger shortcut label="Search teams and players" className="!hidden !h-[34px] w-[280px] !text-[13px] lg:!flex" />
        <button onClick={openSearch} aria-label="Search" className="grid size-9 place-items-center rounded-lg text-muted hover:text-fg lg:hidden">
          <Search size={18} strokeWidth={1.9} />
        </button>
        <NavLink
          to="/settings"
          aria-label="Settings"
          className={({ isActive }) =>
            clsx('grid size-9 place-items-center rounded-lg lg:btn lg:size-8', isActive ? 'text-fg' : 'text-muted hover:text-fg')
          }
        >
          <Settings size={17} strokeWidth={1.75} />
        </NavLink>
      </div>
    </header>
  )
}

/**
 * A sport in the top bar. Pointer: hovering opens its pages, clicking goes to the same page
 * for this sport (Scores by default). Keyboard and touch: activating toggles the menu.
 * Phones skip the menu; the sport nav under the bar lists the pages.
 */
function SportMenu({ league, active, section }: { league: LeagueId; active: boolean; section?: Section }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const wrap = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const pointer = useRef<string>('')
  const timer = useRef<number>(undefined)
  const target = `/${league}/${section ?? 'scores'}`

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  const hover = (next: boolean) => {
    if (!matchMedia('(hover: hover) and (min-width: 1024px)').matches) return
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setOpen(next), next ? 60 : 140)
  }

  return (
    <div
      ref={wrap}
      className="relative"
      onMouseEnter={() => hover(true)}
      onMouseLeave={() => hover(false)}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false)
          button.current?.focus()
        }
      }}
      onBlur={(e) => !wrap.current?.contains(e.relatedTarget as Node) && setOpen(false)}
    >
      <button
        ref={button}
        aria-expanded={open}
        aria-controls={`menu-${league}`}
        aria-current={active ? 'true' : undefined}
        onPointerDown={(e) => (pointer.current = e.pointerType)}
        onClick={(e) => {
          const phone = !matchMedia('(min-width: 1024px)').matches
          const mouse = e.detail > 0 && pointer.current === 'mouse'
          pointer.current = ''
          if (phone || mouse) return navigate(target)
          setOpen(!open)
        }}
        className={clsx(
          'flex h-8 items-center gap-1 rounded-lg px-2.5 text-[14px] font-medium transition-colors',
          active ? 'bg-raised text-fg shadow-thumb' : 'text-muted hover:text-fg',
          open && !active && 'text-fg',
        )}
      >
        {SPORT_NAMES[league].short}
        <ChevronDown size={13} strokeWidth={2.25} className={clsx('hidden text-faint transition-transform lg:block', open && 'rotate-180')} />
      </button>
      <div
        id={`menu-${league}`}
        hidden={!open}
        className="absolute top-full left-0 z-50 pt-2"
      >
        <ul className="w-52 rounded-xl border border-line-strong bg-surface p-1.5 shadow-pop">
          <li className="px-2.5 pt-1.5 pb-1 text-[11px] font-medium tracking-wide text-faint uppercase">{SPORT_NAMES[league].long}</li>
          {SECTIONS.map((s) => (
            <li key={s.slug}>
              <NavLink
                to={`/${league}/${s.slug}`}
                className={({ isActive }) =>
                  clsx('flex h-9 items-center rounded-lg px-2.5 text-[14px] transition-colors', isActive ? 'bg-raised text-fg' : 'text-fg-2 hover:bg-hover hover:text-fg')
                }
              >
                {s.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/** A sport's pages, under the top bar. */
function SportNav({ league, section }: { league: LeagueId; section: Section }) {
  return (
    <div className="border-b border-line bg-bg lg:bg-sidebar">
      <div className="flex items-end gap-6 px-4 pt-4 lg:h-(--sport-bar) lg:items-center lg:px-5 lg:pt-0">
        <p className="hidden shrink-0 text-[15px] font-semibold lg:block">{SPORT_NAMES[league].long}</p>
        <nav aria-label={`${SPORT_NAMES[league].long} pages`} className="no-scrollbar -mx-4 flex flex-1 gap-5 overflow-x-auto px-4 lg:mx-0 lg:h-full lg:px-0">
          {SECTIONS.map((s) => (
            <Link
              key={s.slug}
              to={`/${league}/${s.slug}`}
              aria-current={s.slug === section ? 'page' : undefined}
              className={clsx(
                '-mb-px flex shrink-0 items-center border-b-2 pb-2.5 text-[14px] whitespace-nowrap transition-colors lg:mb-0 lg:h-full lg:pb-0 lg:text-[13.5px]',
                s.slug === section ? 'border-fg font-medium text-fg' : 'border-transparent text-muted hover:text-fg',
              )}
            >
              {s.label}
            </Link>
          ))}
        </nav>
      </div>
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
 * under the top bar (and the sport nav, when there is one). On phones only `list` renders,
 * unless `mobile` says to show the detail.
 */
export function SplitView({ list, detail, mobile = 'list' }: { list: React.ReactNode; detail: React.ReactNode; mobile?: 'list' | 'detail' }) {
  const { section } = useSport()
  return (
    <div className={clsx('lg:grid lg:grid-cols-[384px_1fr]', section ? 'lg:h-[calc(100dvh-var(--app-bar)-var(--sport-bar))]' : 'lg:h-[calc(100dvh-var(--app-bar))]')}>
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
