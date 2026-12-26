import { useMemo, useState, type PointerEvent } from 'react'
import type { Game } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { cleanPlay } from '@/lib/football'
import { useSize } from '@/lib/useSize'
import { gameColors } from '../../../shared/sky'
import { chancePaths, nearest, placeScores, winChance, type Moment } from '../../../shared/winChance'
import { Section } from '../ui'
import { periodLabel } from './period'

type Any = any

const HEIGHT = 120
/** Room on the right for the two teams' letters. */
const NAMES = 46
const SCORE = { width: 32, height: 13 }

/** Who was winning, all game: away above the middle, home below, each in its sky colour. What's still to play stays empty. */
export function WinChart({ raw, game }: { raw: Any; game: Game }) {
  const { favs } = useFavorites()
  const colors = gameColors(game, favs)
  const [box, { width: full }] = useSize<HTMLDivElement>()
  const [hover, setHover] = useState<number>()
  const data = useMemo(() => winChance(raw, game), [raw, game])
  if (!data) return null

  const { list, chance } = data
  const width = Math.max(0, full - NAMES)
  const place = (m: Moment) => ({ x: m.at * width, y: m.home * HEIGHT })
  const points = list.map(place)
  const paths = chancePaths(points, HEIGHT)
  const last = list.at(-1)!
  const now = points.at(-1)!
  const scores = placeScores(
    data.scores.map((m) => ({ ...place(m), text: `${m.play!.awayScore}–${m.play!.homeScore}`, id: m.play!.id })),
    points,
    { width, height: HEIGHT },
    SCORE,
  )
  const at = hover === undefined ? undefined : nearest(list, hover)
  const shown = at ?? last

  const onMove = (e: PointerEvent<HTMLDivElement>) => setHover((e.clientX - e.currentTarget.getBoundingClientRect().left) / (width || 1))

  return (
    <Section title={chance ? 'Win chance' : 'Score margin'}>
      {chance && (
        <div className="flex items-baseline justify-between gap-3 pt-3 pb-2.5">
          {[
            { side: game.away, pct: 100 - Math.round(shown.home * 100) },
            { side: game.home, pct: Math.round(shown.home * 100) },
          ].map(({ side, pct }, i) => (
            <span key={side.id} className={i ? 'flex flex-row-reverse items-baseline gap-2 text-right' : 'flex items-baseline gap-2'}>
              <b className="display text-figure">{pct}%</b>
              <span className="text-mute">{side.name}</span>
            </span>
          ))}
        </div>
      )}
      <div ref={box} className="relative touch-pan-y" style={{ height: HEIGHT }} onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(undefined)}>
        {full > 0 && (
          <svg role="img" aria-label={summary(game, last, chance)} width={full} height={HEIGHT} className="overflow-visible">
            <g className="stroke-line">
              <path d={`M0 0H${width}M0 ${HEIGHT}H${width}`} />
              {data.periods.slice(1).map((p) => (
                <path key={p.period} d={`M${p.at * width} 0V${HEIGHT}`} />
              ))}
            </g>
            <path d={paths.away} fill={colors.away} />
            <path d={paths.home} fill={colors.home} />
            <path d={`M0 ${HEIGHT / 2}H${width}`} className="stroke-ink/40" strokeDasharray="4 4" />
            <path d={paths.line} fill="none" className="stroke-ink" strokeWidth={2} strokeLinejoin="round" />
            {scores.map((s) => (
              <g key={s.id} className="fill-ink">
                <rect x={s.x - 3} y={s.y - 3} width={6} height={6} />
                {s.label && (
                  <text x={s.label.x} y={s.label.y} dy="0.36em" textAnchor="middle" className="display text-small">
                    {s.text}
                  </text>
                )}
              </g>
            ))}
            {game.state === 'in' && <rect x={now.x - 4} y={now.y - 4} width={8} height={8} className="fill-ink" />}
            {at && <path d={`M${at.at * width} 0V${HEIGHT}`} className="stroke-mute" />}
            <g textAnchor="end" className="fill-mute text-caption">
              <text x={full} y={11}>
                {game.away.abbr}
              </text>
              <text x={full} y={HEIGHT - 2}>
                {game.home.abbr}
              </text>
            </g>
          </svg>
        )}
      </div>
      <div className="relative mt-1.5 h-5 text-caption text-mute" aria-hidden>
        {at?.play ? (
          <p className="truncate">
            <b className="mr-1.5 font-semibold text-ink">
              {at.play.awayScore}–{at.play.homeScore}
            </b>
            {periodLabel(at.play.period)} {at.play.clock}, {cleanPlay(at.play.text)}
          </p>
        ) : (
          data.periods.map((p, i) => {
            // A short overtime has no room for its name.
            if (((data.periods[i + 1]?.at ?? 1) - p.at) * width < 24) return null
            return (
              <span key={p.period} className="absolute" style={{ left: p.at * width + (i ? 6 : 0) }}>
                {periodLabel(p.period)}
              </span>
            )
          })
        )}
      </div>
    </Section>
  )
}

const chanceText = (game: Game, m: Moment) => (m.home > 0.5 ? `${game.home.name} ${Math.round(m.home * 100)}%` : `${game.away.name} ${100 - Math.round(m.home * 100)}%`)

const summary = (game: Game, m: Moment, chance: boolean) => (chance ? `Win chance over the game, now ${chanceText(game, m)}` : 'Score margin over the game')
