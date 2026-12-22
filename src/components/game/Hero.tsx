import clsx from 'clsx'
import { Link } from 'react-router'
import { hasLost, type Game, type Side } from '@/lib/espn'
import type { LiveDrive } from '@/lib/football'
import { time } from '@/lib/format'
import { liveClock } from '../GameRow'
import { FavButton, LiveDot, Logo, Possession } from '../ui'

/**
 * The scoreboard card: both teams and the score or start time on a plain panel. Each side packs
 * toward the middle (logo, name, score) so scores sit beside their teams; spare width goes to the edges.
 */
export function Hero({ game, drive }: { game: Game; drive?: LiveDrive }) {
  return (
    <section className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-card border border-line bg-panel px-3 py-4 sm:px-6 sm:py-7">
      <TeamSide side={game.away} game={game} hasBall={drive?.team === game.away} />
      <Middle game={game} drive={drive} />
      <TeamSide side={game.home} game={game} hasBall={drive?.team === game.home} right />
    </section>
  )
}

function TeamSide({ side, game, hasBall, right }: { side: Side; game: Game; hasBall: boolean; right?: boolean }) {
  const lost = hasLost(game, side)
  const team = `/${game.league}/team/${side.id}`
  return (
    <div className={clsx('flex min-w-0 items-center gap-3 sm:gap-6', right ? 'flex-row-reverse justify-end' : 'justify-end')}>
      <div className={clsx('flex min-w-0 flex-col items-center gap-1.5 max-sm:w-[76px] sm:flex-row sm:gap-3.5', right && 'sm:flex-row-reverse')}>
        <Link to={team} className="shrink-0" tabIndex={-1} aria-hidden>
          <Logo src={side.logo} alt="" size={56} className={clsx('size-10 sm:size-14', lost && 'opacity-50')} />
        </Link>
        <div className={clsx('min-w-0 max-sm:text-center', right && 'sm:text-right')}>
          <div className={clsx('flex min-w-0 items-center gap-1 max-sm:justify-center', right && 'sm:flex-row-reverse')}>
            <Link to={team} className={clsx('truncate font-display text-[14px] font-medium tracking-display hover:underline sm:text-[20px]', lost && 'text-ink-soft')}>
              {side.rank && <span className="mr-1 font-mono text-[10px] font-normal text-ink-muted sm:text-[12px]">{side.rank}</span>}
              {side.name}
            </Link>
            <FavButton fav={{ league: game.league, id: side.id, abbr: side.abbr, name: side.displayName }} size={13} className="shrink-0 p-1 max-md:hidden" />
          </div>
          {game.state !== 'in' && <div className="font-mono text-[11px] text-ink-muted tnum sm:text-[12px]">{side.record}</div>}
        </div>
      </div>
      {game.state !== 'pre' && (
        <span className={clsx('score relative text-[34px] tracking-display sm:text-heading', lost ? 'text-ink-soft' : 'text-ink')}>
          {side.score}
          {hasBall && (
            <Possession point={right ? 'right' : 'left'} className={clsx('pointer-events-none absolute top-1/2 h-2.5 w-2 -translate-y-1/2', right ? 'right-full mr-2' : 'left-full ml-2')} />
          )}
        </span>
      )}
    </div>
  )
}

/** Between the teams: the clock and down, the start time, or "Final", then the channel and line. */
function Middle({ game, drive }: { game: Game; drive?: LiveDrive }) {
  const { state, odds, broadcast } = game
  const down = drive?.down ?? game.situation?.downDistance
  return (
    <div className="min-w-[84px] px-1 text-center sm:min-w-[132px] sm:px-4">
      {state === 'in' && (
        <>
          <div className="flex items-center justify-center gap-1.5 font-mono text-[12px] font-medium text-live sm:text-[14px]">
            <LiveDot pulse />
            {liveClock(game)}
          </div>
          {down && <div className="mt-1 text-[11px] text-ink-soft sm:text-[13px]">{down}</div>}
          {game.situation?.isRedZone && <div className="mt-1 text-[11px] font-medium text-bad">Red zone</div>}
        </>
      )}
      {state === 'post' && <div className="font-mono text-[12px] text-ink-soft sm:text-[14px]">{game.shortDetail}</div>}
      {state === 'pre' && (
        <>
          <div className="score text-[18px] sm:text-[24px]">{game.timeTBD ? 'TBD' : time(game.date)}</div>
          <div className="mt-0.5 text-[11px] text-ink-soft sm:text-[12px]">{new Date(game.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</div>
        </>
      )}
      {state !== 'post' && (broadcast || odds?.details) && (
        <div className="mt-1.5 flex flex-col items-center gap-0.5 font-mono text-[10.5px] text-ink-muted sm:text-[11px]">
          {broadcast && <span className="max-w-full truncate">{broadcast}</span>}
          {odds?.details && state === 'pre' && (
            <span>
              {odds.details}
              {odds.overUnder != null && ` · o/u ${odds.overUnder}`}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
