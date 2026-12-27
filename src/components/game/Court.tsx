import clsx from 'clsx'
import type { Game } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { useSize } from '@/lib/useSize'
import { COURT, courtLines, courtText, isCourtPlay, shots } from '../../../shared/basketball'
import { gameColors } from '../../../shared/sky'
import { Heading, Section } from '../ui'
import { periodLabel } from './period'

type Any = any

/** Every shot of the game: filled went in, outlined didn't. The latest of a live game has a white edge. */
export function ShotMap({ raw, game, title }: { raw: Any; game: Game; title?: string }) {
  const [box, { width }] = useSize<HTMLDivElement>()
  const { favs } = useFavorites()
  const colors = gameColors(game, favs)
  const list = shots(raw, game)
  if (!list.length) return null
  const scale = width / COURT.width
  const latest = game.state === 'in' ? list.at(-1) : undefined
  const size = Math.min(10, Math.max(6, width / 60))
  const count = (side: typeof game.away) => {
    const theirs = list.filter((s) => s.side === side)
    return `${theirs.filter((s) => s.made).length} of ${theirs.length}`
  }
  return (
    <div>
      {title && <Heading title={title} />}
      <div ref={box} className={clsx('aspect-[94/50]', title && 'mt-3')}>
        {width > 0 && (
          <svg role="img" aria-label={`Shots: ${game.away.name} ${count(game.away)}, ${game.home.name} ${count(game.home)}`} viewBox={`0 0 ${width} ${COURT.height * scale}`} className="block size-full bg-field">
            <g fill="none" className="stroke-ink/28">
              <path d={`M${width / 2} 0V${COURT.height * scale}`} />
              <circle cx={width / 2} cy={25 * scale} r={6 * scale} />
              <path d={courtLines(scale, false)} />
              <path d={courtLines(scale, true)} />
            </g>
            {list.map((s) => {
              const color = s.side === game.away ? colors.away : colors.home
              const z = s === latest ? size + 3 : size
              // Close to an edge a mark stays whole.
              const at = (feet: number, room: number) => Math.max(1, Math.min(room - z - 1, feet * scale - z / 2))
              return <rect key={s.id} x={at(s.x, width)} y={at(s.y, COURT.height * scale)} width={z} height={z} fill={s.made ? color : 'var(--color-ground)'} stroke={s === latest ? 'var(--color-ink)' : color} strokeWidth={1.5} />
            })}
          </svg>
        )}
      </div>
      <div className="mt-2 flex justify-between gap-x-3 text-small max-[359px]:flex-wrap text-mute">
        <span>
          {game.away.name} {count(game.away)}
        </span>
        <span className="max-[359px]:order-last">Filled went in</span>
        <span>
          {game.home.name} {count(game.home)}
        </span>
      </div>
    </div>
  )
}

/** What just happened, then the last few plays. Baskets show the score. */
export function LatestPlays({ raw, game, onAll }: { raw: Any; game: Game; onAll: () => void }) {
  const plays: Any[] = (raw.plays ?? []).filter(isCourtPlay)
  const last = plays.at(-1)
  if (!last) return null
  return (
    <div>
      <h2 className="display text-figure lg:text-[36px]">{courtText(last)}</h2>
      <div className="mt-[18px]">
        <Section title="Latest plays">
          <ol>
            {plays
              .slice(-7, -1)
              .reverse()
              .map((p, i) => {
                const side = [game.away, game.home].find((s) => s.id === String(p.team?.id))
                return (
                  <li key={p.id} className={clsx('grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-line py-[9px] not-first:border-t', i >= 4 && 'max-lg:hidden')}>
                    <div>
                      <div>{courtText(p)}</div>
                      <div className="text-small text-mute tnum">{[side?.name, `${periodLabel(p.period?.number)} ${p.clock?.displayValue ?? ''}`].filter(Boolean).join(', ')}</div>
                    </div>
                    {p.scoringPlay && (
                      <b className="display text-points">
                        {p.awayScore}–{p.homeScore}
                      </b>
                    )}
                  </li>
                )
              })}
          </ol>
          <button type="button" onClick={onAll} className="py-[11px] font-semibold text-mute hover:text-ink">
            All plays
          </button>
        </Section>
      </div>
    </div>
  )
}
