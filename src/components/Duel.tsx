import clsx from 'clsx'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { hasLost, hasPossession, type Game, type Side } from '@/lib/espn'
import { topStatus } from '@/lib/gameText'
import { gameHref, Rank } from './GameRow'
import { Logo, Possession } from './ui'

/** The game at the top of a page. On its own page the teams link to theirs; elsewhere it opens the game. */
export function Duel({ game, own }: { game: Game; own?: boolean }) {
  const { status, meta } = topStatus(game, own)
  const layout = 'grid grid-cols-2 items-start gap-y-3 lg:grid-cols-[minmax(0,1fr)_230px_minmax(0,1fr)] lg:items-center xl:grid-cols-[minmax(0,1fr)_270px_minmax(0,1fr)]'
  const content = (
    <>
      <TopTeam side={game.away} game={game} own={own} />
      <div className="order-last col-span-2 flex items-baseline justify-center gap-2.5 text-center lg:order-none lg:col-span-1 lg:block">
        <div className="display shrink-0 text-clock">{status}</div>
        {meta && <div className="text-mute">{meta}</div>}
      </div>
      <TopTeam side={game.home} game={game} own={own} home />
    </>
  )
  return own ? (
    <div className={layout}>{content}</div>
  ) : (
    <Link to={gameHref(game)} aria-label={`${game.away.name} at ${game.home.name}`} className={layout}>
      {content}
    </Link>
  )
}

function TopTeam({ side, game, own, home }: { side: Side; game: Game; own?: boolean; home?: boolean }) {
  const dim = hasLost(game, side) && 'opacity-50'
  const team = (children: ReactNode, className: string) =>
    own ? (
      <Link to={`/${game.league}/team/${side.id}`} className={clsx(className, 'hover:opacity-85')}>
        {children}
      </Link>
    ) : (
      <span className={className}>{children}</span>
    )
  return (
    <div className={clsx('flex min-w-0 flex-col items-center gap-[5px] text-center lg:gap-4 xl:gap-5', home ? 'lg:flex-row-reverse lg:text-right' : 'lg:flex-row lg:text-left')}>
      <Logo src={side.logo} size={92} className="size-[76px] xl:size-[92px]" />
      <div className="max-w-full min-w-0">
        {team(
          <>
            <Rank side={side} />
            <span className="display truncate text-name">{side.name}</span>
          </>,
          clsx('flex min-w-0 items-baseline gap-1.5 max-lg:justify-center', home && 'lg:justify-end', dim),
        )}
        {side.record && <div className="text-mute max-lg:hidden">{side.record}</div>}
      </div>
      {game.state !== 'pre' && (
        <b className={clsx('display relative text-score', home ? 'lg:mr-auto' : 'lg:ml-auto', dim)}>
          {side.score}
          {hasPossession(game, side) && (
            <Possession point={home ? 'right' : 'left'} className={clsx('absolute top-1/2 h-3 w-[9px] -translate-y-1/2', home ? 'right-full mr-2.5' : 'left-full ml-2.5')} />
          )}
        </b>
      )}
    </div>
  )
}

/** The space a game takes while it loads. */
export const DuelLoading = () => (
  <div aria-busy="true" aria-label="Loading" className="flex h-[211px] items-start justify-between lg:h-[92px]">
    {[0, 1].map((i) => (
      <div key={i} className="flex w-1/2 flex-col items-center gap-4 lg:w-auto lg:flex-row">
        <div className="size-[76px] animate-pulse bg-line xl:size-[92px]" />
        <div className="h-7 w-28 animate-pulse bg-line" />
      </div>
    ))}
  </div>
)
