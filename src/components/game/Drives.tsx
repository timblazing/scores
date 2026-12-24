import clsx from 'clsx'
import type { Game } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { driveBars, shortScore } from '@/lib/football'
import { gameColors } from '../../../shared/sky'
import { Section } from '../ui'
import { periodLabel } from './period'
import { LineScore } from './LineScore'

type Any = any

const LATEST = 8

/** The latest drives as bars on the field, away goal line on the left. Scoring drives and the live one stand out. */
export function Drives({ raw, game }: { raw: Any; game: Game }) {
  const { favs } = useFavorites()
  const colors = gameColors(game, favs)
  const drives = driveBars(raw, game).slice(0, LATEST)
  if (!drives.length) return null
  return (
    <Section title="Drives">
      <ol className="pt-2">
        {drives.map((d) => {
          const on = d.scored || d.live
          const width = Math.max(1.5, Math.abs(d.to - d.from))
          return (
            <li key={d.id} className={clsx('grid h-[26px] grid-cols-[62px_minmax(0,1fr)_84px] items-center gap-2.5 text-small whitespace-nowrap lg:h-7 lg:grid-cols-[68px_minmax(0,1fr)_88px] lg:gap-3.5', on ? 'text-ink' : 'text-mute')}>
              <span className="text-mute tnum">
                {d.period > 4 ? periodLabel(d.period) : `${d.period}Q ${d.clock}`}
              </span>
              <span className="relative h-full border-r border-line bg-[repeating-linear-gradient(90deg,var(--color-line)_0_1px,transparent_1px_10%)]">
                <span
                  className={clsx('absolute top-1/2 h-2 -translate-y-1/2', !on && 'opacity-60')}
                  style={{ left: `${Math.min(d.from, d.to, 100 - width)}%`, width: `${width}%`, background: d.side === game.away ? colors.away : colors.home }}
                />
              </span>
              <span className="truncate">
                <span className="sr-only">{d.side.name}, </span>
                {d.result}
              </span>
            </li>
          )
        })}
      </ol>
    </Section>
  )
}

/** Points by quarter, then every score, latest first. */
export function Scoring({ raw, game }: { raw: Any; game: Game }) {
  const plays: Any[] = [...(raw.scoringPlays ?? [])].reverse()
  if (!plays.length && !game.home.linescores.length) return null
  return (
    <Section title="Scoring">
      <LineScore game={game} />
      <ol>
        {plays.map((p) => (
          <li key={p.id} className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 border-t border-line py-[9px]">
            <b className="display text-[23px] whitespace-nowrap">
              {p.awayScore}–{p.homeScore}
            </b>
            <span className="truncate" title={p.text}>
              {shortScore(p.text ?? '')}
            </span>
            <span className="text-small text-mute">
              {periodLabel(p.period?.number)} {p.clock?.displayValue !== '0:00' && p.clock?.displayValue}
            </span>
          </li>
        ))}
      </ol>
    </Section>
  )
}
