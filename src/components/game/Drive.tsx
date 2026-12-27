import clsx from 'clsx'
import { useState } from 'react'
import type { Game } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { playText, type DriveView } from '@/lib/football'
import { useSize } from '@/lib/useSize'
import { BALL_ROW, endZoneText, fieldShape, YARD_NUMBERS } from '../../../shared/field'
import { gameColors } from '../../../shared/sky'
import { Section } from '../ui'

type Any = any

/** The drive being played, or the last one until the next begins: on the field, in words, then its plays. */
export function Drive({ game, drive }: { game: Game; drive: DriveView }) {
  const last = drive.kind === 'last'
  const summary = [last && 'Last drive', drive.summary].filter(Boolean).join(', ')
  return (
    <div>
      {drive.ball != null && <Field game={game} drive={drive} />}
      <div className="mt-3.5 flex flex-col gap-1 lg:mt-[18px] lg:flex-row lg:items-baseline lg:justify-between lg:gap-5">
        <h2 className="display text-figure lg:text-[36px]">{drive.title}</h2>
        {summary && <p className="text-mute">{summary}</p>}
      </div>
      <div className="mt-[18px]">
        <DrivePlays key={drive.plays.at(-1)?.id} title={last ? 'Last drive' : 'This drive'} plays={drive.plays} count={drive.summary?.match(/^\d+ plays/)?.[0]} />
      </div>
    </div>
  )
}

/** `count` is ESPN's, which leaves out kickoffs and penalties. */
function DrivePlays({ title, plays, count = 'plays' }: { title: string; plays: Any[]; count?: string }) {
  const [all, setAll] = useState(false)
  return (
    <Section title={title}>
      <ol>
        {plays.map((p, i) => (
          <PlayRow key={p.id} play={p} className={clsx(!all && (i >= 5 ? 'hidden' : i >= 3 && 'max-lg:hidden'))} />
        ))}
      </ol>
      {plays.length > 3 && (
        <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className={clsx('py-[11px] font-semibold text-mute hover:text-ink', plays.length <= 5 && 'lg:hidden')}>
          {all ? 'Fewer plays' : `All ${count}`}
        </button>
      )}
    </Section>
  )
}

/** A play in a few words, where it began, and what it gained. Its line is above it, because the rows after it can be hidden. */
function PlayRow({ play, className }: { play: Any; className?: string }) {
  const { text, yards } = playText(play)
  return (
    <li className={clsx('grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-line py-[9px] not-first:border-t', className)}>
      <div>
        <div>{text}</div>
        <div className="text-small text-mute tnum">{[play.start?.downDistanceText, play.clock?.displayValue].filter(Boolean).join(', ')}</div>
      </div>
      {yards !== undefined && <b className={clsx('display text-points tnum', yards <= 0 && 'text-mute')}>{yards > 0 ? `+${yards}` : yards}</b>}
    </li>
  )
}

/** The field from the near sideline, the away team going right: the drive as a bar with a gap at each play, the ball, and the line to reach. */
function Field({ game, drive }: { game: Game; drive: DriveView }) {
  const [box, { width }] = useSize<HTMLDivElement>()
  const { favs } = useFavorites()
  const colors = gameColors(game, favs)
  const wide = width >= 480
  const shape = fieldShape(width, wide ? 190 : 104, wide ? 46 : 34)
  const { x, y, zone } = shape
  const { start, ball = 50, firstDown, team, kind } = drive
  const color = team === game.away ? colors.away : colors.home
  const row = y(BALL_ROW)
  const bar = wide ? 14 : 9
  const logo = wide ? 42 : 30
  const line = (yard: number) => ({ x1: x(yard, 0), x2: x(yard, 1), y1: y(0), y2: y(1) })
  const logoX = Math.max(logo / 2 + 1, Math.min(width - logo / 2 - 1, x(ball, 0)))

  return (
    <div ref={box} style={{ height: shape.height }}>
      {width > 0 && (
        <svg role="img" aria-label={kind === 'now' ? `${team.name} ball, ${drive.title}` : `${team.name}’s last drive`} width={width} height={shape.height} className="block">
          {Array.from({ length: 10 }, (_, i) => (
            <polygon key={i} points={zone(i * 10, i * 10 + 10)} className={i % 2 ? 'fill-field' : 'fill-band'} />
          ))}
          <polygon points={drive.dir > 0 ? zone(80, 100) : zone(0, 20)} className="fill-bad/10" />
          {(['away', 'home'] as const).map((side) => {
            const name = endZoneText(shape, side, game[side])
            return (
              <g key={side}>
                <polygon points={side === 'away' ? zone(-10, 0) : zone(100, 110)} fill={colors[side]} />
                <text transform={name.transform} dy="0.36em" textAnchor="middle" fontSize={name.size} className="display fill-ink">
                  {name.text}
                </text>
              </g>
            )
          })}
          {Array.from({ length: 11 }, (_, i) => (
            <line key={i} {...line(i * 10)} className="stroke-ink" strokeOpacity={i % 10 ? 0.16 : 0.5} />
          ))}
          {YARD_NUMBERS.map((n) => (
            <text key={n.yard} x={x(n.yard, 0.92)} y={y(0.93)} textAnchor="middle" fontSize={wide ? 20 : 13} className="display fill-ink/40">
              {n.label}
            </text>
          ))}
          {firstDown != null && <line {...line(firstDown)} className="stroke-ink" strokeWidth={2} strokeDasharray="5 4" />}
          {start != null && (
            <>
              <line {...line(start)} stroke={color} strokeWidth={2} />
              <rect x={Math.min(x(start, BALL_ROW), x(ball, BALL_ROW))} y={row - bar / 2} width={Math.abs(x(ball, BALL_ROW) - x(start, BALL_ROW))} height={bar} fill={color} />
              {drive.ticks.map((t) => (
                <rect key={t} x={x(t, BALL_ROW) - 1} y={row - bar / 2} width={2} height={bar} className="fill-ground" />
              ))}
            </>
          )}
          {kind === 'now' && (
            <>
              <line {...line(ball)} className="stroke-ink" strokeWidth={2} />
              <rect x={x(ball, BALL_ROW) - 6} y={row - 6} width={12} height={12} className="fill-ink" />
            </>
          )}
          <rect x={logoX - logo / 2} y={1} width={logo} height={logo} className="fill-ground stroke-ink" strokeWidth={2} />
          <image href={team.logo} x={logoX - logo / 2 + 4} y={5} width={logo - 8} height={logo - 8} />
        </svg>
      )}
    </div>
  )
}
