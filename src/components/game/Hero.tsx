import clsx from 'clsx'
import { Link } from 'react-router'
import { hasLost, type Game, type Side } from '@/lib/espn'
import type { LiveDrive } from '@/lib/football'
import { dayDate, time } from '@/lib/format'
import { liveClock } from '../GameRow'
import { FavButton, Logo, Possession } from '../ui'

/**
 * The scoreboard card: teams at the outer edges, scores toward the middle, status between them.
 * Wide screens set each side on one line; narrower ones put the name under the logo and score.
 */
export function Hero({ game, drive }: { game: Game; drive?: LiveDrive }) {
  return (
    <section
      className={clsx(
        'grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 rounded-card border bg-panel px-4 py-5 sm:gap-8 sm:px-8 sm:py-7',
        game.state === 'in' ? 'live-card' : 'border-line',
      )}
    >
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
    <div className={clsx('flex min-w-0 flex-wrap items-center justify-between gap-x-1.5 gap-y-2.5 xl:flex-nowrap xl:gap-x-5', right && 'flex-row-reverse')}>
      <Link to={team} className="shrink-0" tabIndex={-1} aria-hidden>
        <Logo src={side.logo} alt="" size={96} className={clsx('!size-11 sm:!size-20 xl:!size-24', lost && 'opacity-50')} />
      </Link>
      <div className={clsx('min-w-0 max-xl:order-last max-xl:w-full xl:flex-1', right && 'text-right')}>
        <div className={clsx('flex min-w-0 items-center gap-1', right && 'flex-row-reverse')}>
          <Link to={team} className={clsx('truncate font-display text-[16px] font-semibold tracking-display hover:underline sm:text-title', lost && 'text-ink-soft')}>
            {side.rank && <span className="mr-1.5 font-mono text-[11px] font-normal text-ink-muted sm:text-[14px]">{side.rank}</span>}
            {side.name}
          </Link>
          <FavButton fav={{ league: game.league, id: side.id, abbr: side.abbr, name: side.displayName }} size={15} className="shrink-0 p-1 max-md:hidden" />
        </div>
        {game.state !== 'in' && <div className="mt-0.5 font-mono text-[12px] text-ink-muted tnum sm:text-[14px]">{side.record}</div>}
      </div>
      {game.state !== 'pre' && (
        <span className={clsx('score relative text-[28px] tracking-display sm:text-[56px]', lost ? 'text-ink-soft' : 'text-ink')}>
          {side.score}
          {hasBall && (
            <Possession point={right ? 'right' : 'left'} className={clsx('pointer-events-none absolute top-1/2 h-2 w-1.5 -translate-y-1/2 sm:h-2.5 sm:w-2', right ? 'right-full mr-1 sm:mr-2' : 'left-full ml-1 sm:ml-2')} />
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
    <div className={clsx('text-center sm:min-w-[132px]', state !== 'pre' && 'flex flex-col justify-center max-xl:min-h-11 max-xl:self-start max-sm:max-w-[84px] sm:max-xl:min-h-20')}>
      {state === 'in' && (
        <>
          <div className="font-mono text-[12px] font-medium text-live sm:text-[16px]">{liveClock(game)}</div>
          {down && <div className="mt-1 text-[11px] text-ink-soft sm:text-[13px]">{down}</div>}
          {game.situation?.isRedZone && <div className="mt-1 text-[11px] font-medium text-bad">Red zone</div>}
        </>
      )}
      {state === 'post' && <div className="font-mono text-[12px] text-ink-soft sm:text-[16px]">{game.shortDetail}</div>}
      {state === 'pre' && (
        <>
          <div className="score text-[22px] sm:text-[36px]">{game.timeTBD ? 'TBD' : time(game.date)}</div>
          <div className="mt-1 text-[12px] text-ink-soft sm:text-[14px]">{dayDate(new Date(game.date))}</div>
        </>
      )}
      {state !== 'post' && (broadcast || odds?.details) && (
        <div className="mt-1.5 flex flex-col items-center gap-0.5 font-mono text-[11px] text-ink-muted sm:text-[12px]">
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
