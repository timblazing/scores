import type { Game, Side } from '@/lib/espn'
import type { LiveDrive } from '@/lib/football'
import { readable } from '@/lib/format'
import { Card, Logo } from '../ui'

/** A yard from the away goal line as a position across the drawn field, between its 8% end zones. */
const fx = (yard: number) => `${8 + yard * 0.84}%`

/** The live football field: ball, first-down line and the last play. */
export function Field({ game, drive }: { game: Game; drive: LiveDrive }) {
  const { ball, firstDown, spot, team, last } = drive
  if (ball == null) return null
  const endzone = (side: Side) => `color-mix(in srgb, ${readable(side.color)} 32%, var(--color-panel))`
  return (
    <div>
      <div
        className="relative grid h-[54px] grid-cols-[8%_repeat(10,1fr)_8%] overflow-hidden rounded-[10px] border border-line bg-panel"
        role="img"
        aria-label={spot ? `Ball on ${spot}` : 'Field position'}
      >
        <i className="grid place-items-center border-r border-line-strong" style={{ background: endzone(game.away) }}>
          <span className="-rotate-90 font-mono text-[10px] font-medium tracking-widest text-ink/70">{game.away.abbr}</span>
        </i>
        {Array.from({ length: 10 }, (_, i) => (
          <i key={i} className="relative border-r border-line-strong last:border-r-0">
            {i > 0 && <span className="absolute bottom-1 left-0 -translate-x-1/2 font-mono text-[9px] text-ink-faint">{i <= 5 ? i * 10 : 100 - i * 10}</span>}
          </i>
        ))}
        <i className="grid place-items-center border-l border-line-strong" style={{ background: endzone(game.home) }}>
          <span className="rotate-90 font-mono text-[10px] font-medium tracking-widest text-ink/70">{game.home.abbr}</span>
        </i>
        <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-accent" style={{ left: fx(ball) }} />
        {firstDown != null && <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-warn" style={{ left: fx(firstDown) }} />}
        <span
          className="absolute top-1/2 h-[9px] w-[14px] -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-[#c58a4a] shadow-[0_0_0_3px_rgb(0_0_0/.5)]"
          style={{ left: fx(ball) }}
        />
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-4 text-[12px]">
        <span className="min-w-0 truncate text-ink-soft">{last?.text}</span>
        <span className="shrink-0 font-mono text-[11px] text-ink-muted">
          {team.abbr} drive{drive.description && ` · ${drive.description}`}
        </span>
      </div>
    </div>
  )
}

/** The live drive's last few plays, newest first. */
export function CurrentDrive({ drive }: { drive: LiveDrive }) {
  const plays = drive.plays.slice(-6).reverse()
  if (!plays.length) return null
  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <Logo src={drive.team.logo} alt="" size={18} />
          Current drive
        </span>
      }
      action={drive.description && <span className="font-mono text-[11px] text-ink-muted">{drive.description}</span>}
    >
      <ol className="divide-y divide-line px-4 pb-1.5">
        {plays.map((p) => (
          <li key={p.id} className="grid grid-cols-[64px_1fr] gap-3 py-2.5 text-[13px] leading-snug">
            <span className="pt-px font-mono text-[11.5px] text-ink-muted">
              Q{p.period?.number} {p.clock?.displayValue}
            </span>
            <div className="min-w-0">
              {p.start?.downDistanceText && <div className="mb-0.5 text-[11.5px] text-ink-muted">{p.start.downDistanceText}</div>}
              <div className={p.scoringPlay ? 'font-medium text-ink' : 'text-ink-soft'}>{p.text}</div>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  )
}
