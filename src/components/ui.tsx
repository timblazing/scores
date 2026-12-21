import clsx from 'clsx'
import { ChevronLeft, ChevronRight, Star } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { toggleFavorite, useFavorites, type Favorite } from '@/lib/favorites'

export function Logo({ src, alt, size = 32, className }: { src?: string; alt: string; size?: number; className?: string }) {
  // Team logos stand on their own: no backing circle. A missing logo keeps its space empty.
  if (!src) return <div style={{ width: size, height: size }} className={clsx('shrink-0', className)} />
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

function initials(name?: string) {
  if (!name) return ''
  const parts = name.trim().split(/\s+/)
  return parts.length > 1 ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase() : name.slice(0, 2).toUpperCase()
}

export function Headshot({ src, alt, name, size = 40, className }: { src?: string; alt: string; name?: string; size?: number; className?: string }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    setFailed(false)
  }, [src])
  const showImg = !!src && !failed
  return (
    <div
      className={clsx('grid shrink-0 place-items-center overflow-hidden rounded-full bg-selected ring-1 ring-inset ring-white/[0.07]', className)}
      style={{ width: size, height: size }}
    >
      {showImg ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="h-full w-full object-cover object-top"
          onError={() => setFailed(true)}
        />
      ) : (
        name && <span className="font-mono text-[10px] font-medium text-ink-muted select-none">{initials(name)}</span>
      )}
    </div>
  )
}

export function Card({ children, className, title, action }: { children: ReactNode; className?: string; title?: ReactNode; action?: ReactNode }) {
  return (
    <section className={clsx('rounded-card border border-line bg-panel', className)}>
      {title && (
        <header className="flex min-h-11 items-center justify-between gap-3 px-[18px] pt-4 pb-2">
          <h2 className="text-ui font-semibold tracking-ui">{title}</h2>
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
    <div role="tablist" className={clsx('flex gap-0.5 rounded-control bg-control p-0.5 text-label', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={clsx(
            'flex h-[30px] flex-1 items-center justify-center gap-1.5 rounded-chip px-3 font-medium tracking-ui whitespace-nowrap',
            value === o.value ? 'bg-selected text-ink' : 'text-ink-soft hover:text-ink',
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
            '-mb-px border-b-2 py-2.5 text-ui font-medium tracking-ui whitespace-nowrap',
            value === o.value ? 'border-ink text-ink' : 'border-transparent text-ink-soft hover:text-ink',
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
      className={clsx('grid place-items-center rounded-full p-2', on ? 'text-ink' : 'text-ink-muted hover:text-ink-soft', className)}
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
        <div key={i} className="h-14 animate-pulse rounded-card bg-panel" />
      ))}
    </div>
  )
}

export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  return (
    <div className="rounded-card border border-line bg-panel p-6 text-center">
      <p className="font-medium">Couldn't load this from ESPN.</p>
      <p className="mt-1 text-sm text-ink-soft">{error instanceof Error ? error.message : 'Check your connection and try again.'}</p>
      {retry && (
        <button onClick={retry} className="btn mt-4 h-[34px] rounded-control px-3.5 text-ui font-medium tracking-button">
          Try again
        </button>
      )}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-card border border-dashed border-line-strong p-8 text-center text-[13px] text-ink-soft">{children}</div>
}

/** A page's title row: a 24px Outfit title, controls on the right. */
export function PageHeader({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 px-4 pt-6 pb-6 lg:px-0 lg:pt-8 lg:pb-10">
      <h1 className="min-w-0 font-display text-title leading-heading font-medium tracking-display">{title}</h1>
      {children}
    </div>
  )
}

/** A section's heading: 20px Outfit title with an optional control on the right. */
export function SectionHeader({ title, action, live }: { title: ReactNode; action?: ReactNode; live?: boolean }) {
  return (
    <header className="flex items-center gap-3 px-4 lg:px-0">
      <h2 className="flex items-center gap-2 font-display text-section leading-heading font-medium tracking-display">
        {live && <span className="size-2 self-center rounded-full bg-live shadow-[0_0_8px_var(--color-live)]" aria-hidden />}
        {title}
      </h2>
      {action && <div className="ml-auto text-ui font-medium text-ink-soft [&_a:hover]:text-ink [&_button:hover]:text-ink">{action}</div>}
    </header>
  )
}

/** Compact single-period navigator: < Label > with an optional reset button (Today / This week). */
export function PeriodStepper({
  label,
  onPrev,
  onNext,
  canPrev = true,
  canNext = true,
  prevLabel = 'Previous',
  nextLabel = 'Next',
  reset,
}: {
  label: ReactNode
  onPrev: () => void
  onNext: () => void
  canPrev?: boolean
  canNext?: boolean
  prevLabel?: string
  nextLabel?: string
  reset?: { label: string; onClick: () => void }
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="inline-flex h-[34px] items-center gap-0.5 rounded-control bg-control px-0.5">
        <button
          type="button"
          onClick={onPrev}
          disabled={!canPrev}
          aria-label={prevLabel}
          className="grid size-[30px] shrink-0 place-items-center rounded-chip text-ink-soft hover:bg-selected hover:text-ink disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="min-w-24 px-1.5 text-center text-ui font-medium tracking-ui whitespace-nowrap text-ink tnum select-none">{label}</span>
        <button
          type="button"
          onClick={onNext}
          disabled={!canNext}
          aria-label={nextLabel}
          className="grid size-[30px] shrink-0 place-items-center rounded-chip text-ink-soft hover:bg-selected hover:text-ink disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronRight size={16} />
        </button>
      </div>
      {reset && (
        <button type="button" onClick={reset.onClick} className="btn h-[34px] rounded-control px-3.5 text-ui font-medium tracking-button">
          {reset.label}
        </button>
      )}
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
        'relative h-6 w-10 shrink-0 rounded-full border disabled:opacity-50',
        checked ? 'border-transparent bg-ink' : 'border-line-strong bg-control',
      )}
    >
      <span
        className={clsx(
          'absolute top-1/2 size-[18px] -translate-y-1/2 rounded-full transition-[left,background-color] duration-150',
          checked ? 'left-[19px] bg-ground' : 'left-[2px] bg-ink-faint',
        )}
      />
    </button>
  )
}
