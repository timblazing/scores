import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { Fragment, useEffect, useId, useRef, useState, type MouseEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { flushSync } from 'react-dom'
import { Empty, Headshot, Heading, Logo, PersonText, personRow } from '@/components/ui'
import { getTeams, headshot, LEAGUE_IDS, LEAGUE_TITLES, searchPlayers, teamLogo, type TeamLite } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { addRecent, useRecents, type Recent } from '@/lib/recents'
import { OPEN_SEARCH } from '@/lib/search'
import { useFollowingSky } from '@/lib/skies'
import { SiteHeader } from './SiteHeader'
import { Sky } from './Sky'

/** A result, or something opened before. */
type Item = Recent & { key: string }

const href = (i: Item) => `/${i.league}/${i.kind}/${i.id}`

function scoreTeam(t: TeamLite, term: string) {
  const name = t.displayName.toLowerCase()
  if (t.abbr.toLowerCase() === term || t.name.toLowerCase() === term) return 3
  if (name.startsWith(term) || name.split(' ').some((w) => w.startsWith(term))) return 2
  return term.length >= 4 && name.includes(term) ? 1 : 0
}

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

/** Search, over whatever page you were on: opened by the header's button, "/" or ⌘K. */
export function SearchPage() {
  const ref = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const listId = useId()
  const { favs } = useFavorites()
  const recents = useRecents()
  const sky = useFollowingSky()

  const show = () => {
    if (ref.current?.open) return
    // Render the field inside the tap that asked for it, or iPhones won't raise the keyboard.
    flushSync(() => setOpen(true))
    ref.current?.showModal()
    ref.current?.querySelector('input')?.focus()
  }
  const close = () => ref.current?.close()
  /** Header links can lead to the page underneath, which wouldn't change the route. */
  const closeOnLink = (e: MouseEvent) => {
    if (e.target instanceof Element && e.target.closest('a')) close()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault()
        show()
      }
    }
    window.addEventListener(OPEN_SEARCH, show)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener(OPEN_SEARCH, show)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  // Close when the route changes (e.g. browser back while open).
  useEffect(() => {
    close()
  }, [pathname])

  const term = q.trim().toLowerCase()
  const debounced = useDebounced(term, 200)

  const teams = useQueries({
    queries: LEAGUE_IDS.map((l) => ({ queryKey: ['teams', l], queryFn: () => getTeams(l), staleTime: Infinity, enabled: open })),
  })
  const players = useQuery({
    queryKey: ['search-players', debounced],
    queryFn: ({ signal }) => searchPlayers(debounced, signal),
    enabled: open && debounced.length >= 2,
    staleTime: 10 * 60_000,
    placeholderData: keepPreviousData,
  })

  const teamItems: Item[] = !term
    ? []
    : teams
        .flatMap((r) => r.data ?? [])
        .map((t) => ({ t, s: scoreTeam(t, term) }))
        .filter((x) => x.s > 0)
        .sort((a, b) => b.s - a.s || a.t.displayName.localeCompare(b.t.displayName))
        .slice(0, 6)
        .map(({ t }) => ({ kind: 'team', key: `t-${t.league}-${t.id}`, league: t.league, id: t.id, name: t.displayName, meta: LEAGUE_TITLES[t.league], image: teamLogo(t.league, t.abbr, 88, t.id) }))

  const searchable = term.length >= 2
  const playerItems: Item[] = (searchable ? (players.data ?? []) : []).slice(0, 8).map((p) => ({
    kind: 'player',
    key: `p-${p.league}-${p.id}`,
    league: p.league,
    id: p.id,
    name: p.name,
    meta: [p.team ?? 'Free agent', p.position].filter(Boolean).join(', '),
    image: headshot(p.league, p.id, 88),
  }))

  const favItems: Item[] = favs.map((f) => ({
    kind: 'team',
    key: `f-${f.league}-${f.id}`,
    league: f.league,
    id: f.id,
    name: f.name,
    meta: LEAGUE_TITLES[f.league],
    image: teamLogo(f.league, f.abbr, 88, f.id),
  }))
  const recent = { title: 'Recent', items: recents.map((r): Item => ({ ...r, key: `r-${r.kind}-${r.league}-${r.id}` })) }

  const lists = !term
    ? [{ title: 'Following', items: favItems }, recent]
    : [{ title: 'Teams', items: teamItems }, searchable ? { title: 'Players', items: playerItems } : recent]
  const items = lists.flatMap((l) => l.items)
  const searching = searchable && (debounced !== term || players.isFetching)

  useEffect(() => setActive(0), [term])

  let emptyMessage: string | undefined
  if (!items.length) {
    if (!term) emptyMessage = 'Teams and players in the NFL, college football and the NBA.'
    else if (!searchable) emptyMessage = 'Keep typing.'
    else if (searching) emptyMessage = 'Searching.'
    else if (players.data) emptyMessage = `No teams or players match “${q.trim()}”.`
  }

  const go = (i: Item | undefined) => {
    if (!i) return
    addRecent(i)
    close()
    navigate(href(i))
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!items.length) return
      const next = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
      setActive(next)
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: 'nearest' })
    } else if (e.key === 'Enter') {
      e.preventDefault()
      go(items[active])
    }
  }

  const option = (i: Item, idx: number) => (
    <div
      key={i.key}
      id={`${listId}-${idx}`}
      role="option"
      aria-selected={idx === active}
      onMouseMove={() => setActive(idx)}
      onClick={() => go(i)}
      className={clsx(personRow, 'cursor-pointer', idx === active && 'border-ink')}
    >
      {i.kind === 'team' ? <Logo src={i.image} size={36} className="mx-auto" /> : <Headshot src={i.image} className="h-9 w-11" />}
      <PersonText name={i.name} meta={i.meta} />
    </div>
  )

  let idx = 0
  const section = (title: string, list: Item[], note?: string) =>
    list.length > 0 && (
      <div role="group" aria-label={title} className="min-w-0">
        <Heading title={title} note={note} />
        {list.map((i) => option(i, idx++))}
      </div>
    )

  return (
    <dialog
      ref={ref}
      aria-label="Search teams and players"
      onClose={() => {
        setOpen(false)
        setQ('')
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-ground p-0 text-ink"
    >
      {open && (
        <div className="relative isolate min-h-full pt-safe" onClickCapture={closeOnLink}>
          <Sky {...sky} />
          <SiteHeader pathname="" />
          <div className="page pb-[calc(48px+env(safe-area-inset-bottom))] lg:pb-16">
            <div className="pt-[78px] lg:pt-28">
              <div className="flex items-center gap-4 border-b-2 border-ink pb-2.5">
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder="Search"
                  className="display w-full min-w-0 bg-transparent text-title caret-ink outline-none placeholder:text-quiet"
                  type="text"
                  inputMode="search"
                  enterKeyHint="go"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  aria-label="Search teams and players"
                  role="combobox"
                  aria-expanded={items.length > 0}
                  aria-controls={listId}
                  aria-autocomplete="list"
                  aria-activedescendant={items.length ? `${listId}-${active}` : undefined}
                />
                <button type="button" onClick={close} className="shrink-0 text-mute hover:text-ink">
                  <span className="lg:hidden">Cancel</span>
                  <span className="max-lg:hidden">Esc</span>
                </button>
              </div>
            </div>
            <div id={listId} role="listbox" aria-label="Results" className="mt-7 grid items-start gap-x-column gap-y-8 lg:mt-12 lg:grid-cols-2">
              {lists.map((l) => (
                <Fragment key={l.title}>{section(l.title, l.items, l.title === 'Players' && searching ? 'Searching' : undefined)}</Fragment>
              ))}
            </div>
            {emptyMessage && <Empty>{emptyMessage}</Empty>}
            {players.isError && <p className="mt-6 text-mute">Player search isn’t working right now. Teams still are.</p>}
          </div>
        </div>
      )}
    </dialog>
  )
}
