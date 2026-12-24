import clsx from 'clsx'
import { Link } from 'react-router'

export interface Bar {
  id: string
  value: number
  /** Under the bar: the opponent. */
  label?: string
  title: string
  to: string
}

const LABEL_ROOM = 24

/** A bar per game, white above zero and grey below, each with its value. */
export function BarChart({ bars, signed }: { bars: Bar[]; signed?: boolean }) {
  // One blowout shouldn't flatten every other game.
  const sorted = bars.map((b) => Math.abs(b.value)).sort((a, b) => a - b)
  const cap = signed ? Math.max(30, sorted[Math.floor(sorted.length / 2)] * 2) : Infinity
  const size = (v: number) => Math.max(-cap, Math.min(cap, v))
  const up = Math.max(0, ...bars.map((b) => size(b.value)))
  const down = Math.max(0, ...bars.map((b) => -size(b.value)))
  const share = (v: number) => (up + down ? Math.abs(size(v)) / (up + down) : 0)
  const zero = up + down ? up / (up + down) : 1
  return (
    <div className="mt-3 flex gap-1 lg:gap-1.5">
      {bars.map((b) => {
        const bar = `max(1px, calc((100% - ${2 * LABEL_ROOM}px) * ${share(b.value)}))`
        const axis = `calc(${LABEL_ROOM}px + (100% - ${2 * LABEL_ROOM}px) * ${zero})`
        const above = b.value >= 0
        return (
          <Link key={b.id} to={b.to} title={b.title} aria-label={b.title} className="group min-w-0 flex-1 text-center">
            <span className={clsx('relative block', signed ? 'h-[150px] lg:h-[210px]' : '-mb-5 h-[150px] lg:h-[190px]')}>
              {signed && <span className="absolute -inset-x-1 h-px bg-line" style={{ top: axis }} />}
              <span
                className={clsx('absolute inset-x-0 group-hover:opacity-85', above ? 'bg-ink' : 'bg-below')}
                style={{ height: bar, ...(above ? { bottom: `calc(100% - (${axis}))` } : { top: axis }) }}
              />
              <span className="display absolute inset-x-0 text-tab lg:text-period" style={above ? { bottom: `calc(100% - (${axis}) + ${bar} + 5px)` } : { top: `calc(${axis} + ${bar} + 5px)` }}>
                {signed && b.value > 0 && '+'}
                {b.value}
              </span>
            </span>
            {b.label && <span className="relative flex justify-center text-micro text-mute lg:text-caption">{b.label}</span>}
          </Link>
        )
      })}
    </div>
  )
}
