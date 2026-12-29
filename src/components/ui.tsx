import clsx from 'clsx'
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { LeagueId } from '@/lib/espn'
import { toggleFavorite, useFavorites, type Favorite } from '@/lib/favorites'
import { ago } from '@/lib/format'
import { Icon } from './Icon'

/** A team's logo. A missing one keeps its space. */
export function Logo({ src, alt = '', size = 24, className }: { src?: string; alt?: string; size?: number; className?: string }) {
  if (!src) return <span style={{ width: size, height: size }} className={clsx('block shrink-0', className)} />
  return <img src={src} alt={alt} width={size} height={size} loading="lazy" decoding="async" className={clsx('shrink-0 object-contain', className)} />
}

/**
 * A team's name in a list. A college whose name doesn't fit goes by its abbreviation: the box is one line high, so a
 * name that is too long wraps out of sight and uncovers the abbreviation, which takes no width of its own.
 */
export function FitName({ league, name, abbr, prefix = '', className }: { league: LeagueId; name: string; abbr?: string; prefix?: string; className?: string }) {
  if (league !== 'cfb' || !abbr) return <span className={clsx('display truncate text-row', className)}>{prefix + name}</span>
  return (
    <span className={clsx('display flex h-[1em] min-w-0 flex-wrap overflow-hidden text-row whitespace-pre', className)}>
      <span aria-hidden className="w-0">
        {prefix + abbr}
      </span>
      <span className="relative shrink-0 bg-ground">{prefix + name}</span>
    </span>
  )
}

/** A player's photo standing on the line below it. A missing one keeps its space. */
export function Headshot({ src, className }: { src?: string; className: string }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])
  if (!src || failed) return <span className={clsx('block shrink-0', className)} />
  return <img src={src} alt="" loading="lazy" decoding="async" className={clsx('shrink-0 object-contain object-bottom', className)} onError={() => setFailed(true)} />
}

/** Starts every section: a small grey title with an optional note on the right. */
export function Heading({ title, note }: { title: ReactNode; note?: ReactNode }) {
  return (
    <header className="flex items-baseline justify-between gap-4 pb-1">
      <h2 className="font-semibold text-mute">{title}</h2>
      {note && <span className="text-right text-small leading-tight text-mute">{note}</span>}
    </header>
  )
}

export function Section({ title, note, children, className }: { title: ReactNode; note?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={clsx('min-w-0', className)}>
      <Heading title={title} note={note} />
      {children}
    </section>
  )
}

const tabStyle = (on: boolean) =>
  clsx('shrink-0 border-b-2 pb-1 text-tab font-semibold whitespace-nowrap', on ? 'border-ink text-ink' : 'border-transparent text-mute hover:text-ink')

const tabRow = 'no-scrollbar -my-1 flex gap-5 overflow-x-auto py-1 lg:gap-[26px]'

/** One choice in a set: page sections, conferences and views alike. `small`: long labels shrink on the narrowest phones. */
export function Tabs<T extends string>({ value, onChange, options, className, label, small }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; className?: string; label: string; small?: boolean }) {
  return (
    <div role="tablist" aria-label={label} className={clsx(tabRow, className)}>
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)} className={clsx(tabStyle(value === o.value), small && 'max-[359px]:text-small')}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Tabs that are pages of their own. */
export function LinkTabs({ current, options, label }: { current: string; options: { to: string; label: string }[]; label: string }) {
  return (
    <nav aria-label={label} className={tabRow}>
      {options.map((o) => (
        <Link key={o.to} to={o.to} aria-current={o.to === current ? 'page' : undefined} className={tabStyle(o.to === current)}>
          {o.label}
        </Link>
      ))}
    </nav>
  )
}

/** The row under a page's top: tabs, with a second control at the right end. */
export const TabBar = ({ children }: { children: ReactNode }) => (
  <div className="mt-5 mb-[18px] flex flex-col gap-[18px] lg:mt-8 lg:mb-7 lg:flex-row lg:items-center lg:justify-between lg:gap-8">{children}</div>
)

export const buttonStyle = (tone: 'primary' | 'quiet' = 'quiet') =>
  clsx('inline-block h-9 shrink-0 rounded-pill px-[18px] text-body leading-9 font-semibold whitespace-nowrap hover:opacity-85', tone === 'primary' ? 'bg-ink text-ground' : 'bg-fill text-ink')

export function useFollow(fav: Favorite) {
  const { isFav } = useFavorites()
  const on = isFav(fav.league, fav.id)
  return { 'aria-pressed': on, onClick: () => toggleFavorite(fav), children: on ? 'Following' : 'Follow' }
}

/** Back, and one action, on the solid part of a phone page's sky. */
export function PhoneBar({ children }: { children?: ReactNode }) {
  return (
    <div className="flex h-9 items-center justify-between text-tab font-semibold lg:hidden">
      <button type="button" aria-label="Back" onClick={() => (history.length > 1 ? history.back() : (location.href = '/'))} className="-ml-2.5 p-1">
        <Icon name="left" size={24} />
      </button>
      {children}
    </div>
  )
}

/** Marks a followed team beside its name. */
export const FollowingStar = () => (
  <span role="img" className="shrink-0 font-text text-caption text-ink" aria-label="Following">
    ★
  </span>
)

/** Filled triangle pointing at the team with the ball. */
export function Possession({ point = 'left', className }: { point?: 'left' | 'right'; className?: string }) {
  return (
    <svg viewBox="0 0 6 8" role="img" aria-label="Has the ball" className={clsx('shrink-0 fill-current', className)}>
      <path d={point === 'left' ? 'M0 4 6 0v8z' : 'M6 4 0 0v8z'} />
    </svg>
  )
}

export function Loading({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading" className="divide-y divide-line">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex h-[77px] flex-col justify-center gap-3">
          <div className="h-4 w-2/5 animate-pulse bg-line" />
          <div className="h-4 w-1/3 animate-pulse bg-line" />
        </div>
      ))}
    </div>
  )
}

export function ErrorState({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="border-t border-line py-5">
      <p className="font-semibold">Couldn’t load this from ESPN.</p>
      <p className="mt-0.5 text-small text-mute">{error instanceof Error ? error.message : 'Check your connection and try again.'}</p>
      <button type="button" onClick={retry} className={clsx(buttonStyle(), 'mt-4')}>
        Try again
      </button>
    </div>
  )
}

export const Empty = ({ children }: { children: ReactNode }) => <p className="py-4 text-mute">{children}</p>

/** The title at the top of a page that isn't about one game. `long`: a name that would wrap up into the sky beside a photo, set smaller. */
export const PageTitle = ({ children, long }: { children: ReactNode; long?: boolean }) => <h1 className={clsx('display text-title', long && 'lg:text-title-phone')}>{children}</h1>

/** One big number, four in a row at the top of a team or player page. */
export function Stats({ items }: { items: { value: ReactNode; label: string }[] }) {
  if (!items.length) return null
  return (
    <dl className="flex justify-between gap-2 lg:ml-auto lg:gap-9">
      {items.map((s) => (
        <div key={s.label} className="flex min-w-0 flex-col-reverse justify-end">
          <dt className="text-caption text-mute lg:text-small lg:whitespace-nowrap">{s.label}</dt>
          <dd className="display text-stat">{s.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** A player or team in a list: picture, name, second line. */
export function PersonText({ name, meta }: { name: ReactNode; meta?: ReactNode }) {
  return (
    <span className="min-w-0">
      <span className="display block truncate text-row">{name}</span>
      {meta && <span className="block truncate text-small leading-snug text-mute">{meta}</span>}
    </span>
  )
}

/** A hairline under every row of a list but its last. The last one keeps the space, so it can still light up on hover. */
export const rowLine = 'border-b border-line last:border-transparent'

export const personRow = `grid min-h-14 grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-3 py-2 hover:border-ink ${rowLine}`

/** A fact: its name on the left, its value on the right. */
export function Fact({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className={`flex items-start justify-between gap-6 py-row ${rowLine}`}>
      <dt className="shrink-0 text-mute">{label}</dt>
      <dd className="min-w-0 text-right font-semibold">{children}</dd>
    </div>
  )
}

/** Out reads as lost, anything less certain as a warning. */
export const injuryTone = (status?: string) => (/out|reserve/i.test(status ?? '') ? 'text-bad' : 'text-warn')

/** A story: its headline and age. Opens in a new tab. */
export function Story({ headline, published, url }: { headline: string; published?: string; url?: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className={`grid grid-cols-[minmax(0,1fr)_auto] gap-5 py-row hover:border-ink ${rowLine}`}>
      <span className="font-semibold">{headline}</span>
      {published && <span className="text-small text-mute">{ago(published)}</span>}
    </a>
  )
}

/** Steps through weeks or days, with a way back to now. */
export function Stepper({
  label,
  onPrev,
  onNext,
  canPrev = true,
  canNext = true,
  unit,
  reset,
}: {
  label: ReactNode
  onPrev: () => void
  onNext: () => void
  canPrev?: boolean
  canNext?: boolean
  unit: 'day' | 'week'
  reset?: { label: string; onClick: () => void }
}) {
  const step = '-m-2 p-2 disabled:opacity-30'
  return (
    <div className="flex items-center gap-5 lg:flex-row-reverse">
      <div className="flex items-center gap-2.5">
        <button type="button" aria-label={`Previous ${unit}`} onClick={onPrev} disabled={!canPrev} className={step}>
          <Icon name="left" size={20} />
        </button>
        <span className="display text-row whitespace-nowrap" aria-live="polite">
          {label}
        </span>
        <button type="button" aria-label={`Next ${unit}`} onClick={onNext} disabled={!canNext} className={step}>
          <Icon name="right" size={20} />
        </button>
      </div>
      {reset && (
        <button type="button" onClick={reset.onClick} className="font-semibold text-mute hover:text-ink">
          {reset.label}
        </button>
      )}
    </div>
  )
}

export function Switch({ checked, disabled, onChange, label }: { checked: boolean; disabled?: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={clsx('h-6 w-11 shrink-0 p-1 disabled:opacity-50', checked ? 'bg-ink' : 'bg-fill')}
    >
      <span className={clsx('block size-4', checked ? 'ml-5 bg-ground' : 'bg-ink')} />
    </button>
  )
}
