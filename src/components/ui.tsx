import clsx from 'clsx'
import { Star } from 'lucide-react'
import type { ReactNode } from 'react'
import { toggleFavorite, useFavorites, type Favorite } from '@/lib/favorites'

export function Logo({ src, alt, size = 32, className }: { src?: string; alt: string; size?: number; className?: string }) {
  if (!src) return <div style={{ width: size, height: size }} className={clsx('rounded-full bg-raised', className)} />
  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className={clsx('shrink-0 object-contain', className)}
      style={{ width: size, height: size }}
    />
  )
}

export function Headshot({ src, alt, size = 40 }: { src?: string; alt: string; size?: number }) {
  return (
    <div className="shrink-0 overflow-hidden rounded-full bg-raised" style={{ width: size, height: size }}>
      {src && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="h-full w-full object-cover object-top"
          onError={(e) => (e.currentTarget.style.display = 'none')}
        />
      )}
    </div>
  )
}

export function Card({ children, className, title, action }: { children: ReactNode; className?: string; title?: ReactNode; action?: ReactNode }) {
  return (
    <section className={clsx('rounded-card border border-line bg-surface shadow-card', className)}>
      {title && (
        <header className="flex min-h-11 items-center justify-between gap-3 px-4 pt-3.5 pb-2">
          <h2 className="text-[14px] font-semibold">{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: ReactNode }[]
  className?: string
}) {
  return (
    <div role="tablist" className={clsx('flex gap-0.5 rounded-[9px] border border-line bg-well p-[3px] text-[13px]', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={clsx(
            'flex h-7 flex-1 items-center justify-center gap-1.5 rounded-md px-3 font-medium whitespace-nowrap transition-colors',
            value === o.value ? 'bg-raised text-fg shadow-thumb' : 'text-muted hover:text-fg',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Underlined text tabs for page sections. */
export function Tabs<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; className?: string }) {
  return (
    <div role="tablist" className={clsx('no-scrollbar flex gap-6 overflow-x-auto border-b border-line px-4', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={clsx(
            '-mb-px border-b-2 py-2.5 text-[14px] whitespace-nowrap transition-colors',
            value === o.value ? 'border-fg text-fg' : 'border-transparent text-muted hover:text-fg',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function FavButton({ fav, className, size = 18 }: { fav: Favorite; className?: string; size?: number }) {
  const { isFav } = useFavorites()
  const on = isFav(fav.league, fav.id)
  return (
    <button
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        toggleFavorite(fav)
      }}
      aria-pressed={on}
      aria-label={on ? `Unfollow ${fav.name}` : `Follow ${fav.name}`}
      className={clsx('grid place-items-center rounded-full p-2 transition-colors', on ? 'text-fg' : 'text-faint hover:text-muted', className)}
    >
      <Star size={size} fill={on ? 'currentColor' : 'none'} strokeWidth={1.75} />
    </button>
  )
}

/** Filled triangle beside a score, pointing at the team with the ball. `side` is which team it points at. */
export function Possession({ side, className }: { side: 'left' | 'right'; className?: string }) {
  return (
    <svg
      viewBox="0 0 6 8"
      role="img"
      aria-label="Has possession"
      className={clsx('pointer-events-none absolute top-1/2 h-2 w-1.5 -translate-y-1/2 fill-current', side === 'left' ? 'left-full' : 'right-full', className)}
    >
      <path d={side === 'left' ? 'M0 4 6 0v8z' : 'M6 4 0 0v8z'} />
    </svg>
  )
}

export function Loading({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-card bg-surface" />
      ))}
    </div>
  )
}

export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  return (
    <div className="rounded-card border border-line bg-surface p-6 text-center">
      <p className="font-medium">Couldn't load this from ESPN.</p>
      <p className="mt-1 text-sm text-muted">{error instanceof Error ? error.message : 'Check your connection and try again.'}</p>
      {retry && (
        <button onClick={retry} className="btn mt-4 h-8 rounded-lg px-3 text-[13px] font-medium">
          Try again
        </button>
      )}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-card border border-dashed border-line-strong p-8 text-center text-[13px] text-muted">{children}</div>
}

/** A page's title row: the title (and an optional line under it) on the left, controls on the right. */
export function PageHeader({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 px-4 pt-5 pb-4 lg:px-0 lg:pt-8 lg:pb-5">
      <div className="min-w-0">
        <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.02em]">{title}</h1>
        {sub && <p className="mt-1 text-[13px] text-faint">{sub}</p>}
      </div>
      {children}
    </div>
  )
}

/** The row under a sport's tabs: an optional label (a week, a date range) and the section's controls. */
export function SectionBar({ label, children }: { label?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 pt-4 pb-4 lg:px-0 lg:pt-6">
      {label && <p className="text-[14px] font-medium text-fg-2">{label}</p>}
      {children}
    </div>
  )
}

/**
 * Oversized, low-opacity team logo for team-color gradient headers. Bleeds off the
 * given edge and fades toward the content so it never competes with text.
 * The parent must be `relative overflow-hidden`; content above it needs `relative`.
 */
export function Watermark({ src, side = 'right' }: { src?: string; side?: 'left' | 'right' }) {
  if (!src) return null
  return (
    <img
      src={src}
      alt=""
      aria-hidden
      draggable={false}
      onError={(e) => (e.currentTarget.style.display = 'none')}
      className={clsx(
        'pointer-events-none absolute top-1/2 size-[240px] -translate-y-1/2 object-contain opacity-[0.09] select-none sm:size-[320px]',
        side === 'right' ? '-right-24 sm:-right-16' : '-left-24 sm:-left-16',
      )}
      style={{ maskImage: `linear-gradient(to ${side === 'right' ? 'left' : 'right'}, #000 30%, transparent 90%)` }}
    />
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
      className={clsx(
        'relative h-6 w-10 shrink-0 rounded-full border transition-colors disabled:opacity-50',
        checked ? 'border-transparent bg-fg' : 'border-line-strong bg-well',
      )}
    >
      <span
        className={clsx(
          'absolute top-1/2 size-[18px] -translate-y-1/2 rounded-full shadow-thumb transition-[left,background-color] duration-150',
          checked ? 'left-[19px] bg-bg' : 'left-[2px] bg-[#5e5e5e]',
        )}
      />
    </button>
  )
}
