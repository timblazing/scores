import clsx from 'clsx'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { hasLost, hasPossession, type Game, type Side } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { rowStatus, type RowStatus } from '@/lib/gameText'
import { FollowingStar, Logo, Possession } from './ui'

export const gameHref = (g: Pick<Game, 'league' | 'id'>) => `/${g.league}/game/${g.id}`

/** A college ranking, small and quiet before the name. */
export const Rank = ({ side }: { side: Side }) => (side.rank ? <span className="shrink-0 font-text text-caption leading-none font-medium text-mute">{side.rank}</span> : null)

/** What marks a live game anywhere: its quarter and clock on a white block. */
export const Live = ({ children }: { children: ReactNode }) => (
  <span className="display inline-block max-w-full truncate bg-ink px-[0.3em] pt-[0.17em] pb-[0.1em] align-top text-ground">{children}</span>
)

const Status = ({ status, look }: RowStatus) =>
  look === 'live' ? (
    <div className="mb-[3px] text-period leading-none">
      <Live>{status}</Live>
    </div>
  ) : (
    <div className={clsx('truncate font-semibold', look === 'quiet' && 'text-mute')}>{status}</div>
  )

function TeamName({ side, game, star = true }: { side: Side; game: Game; star?: boolean }) {
  const { isFav } = useFavorites()
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <Rank side={side} />
      <span className="display truncate text-row">{side.name}</span>
      {star && isFav(game.league, side.id) && <FollowingStar />}
      {hasPossession(game, side) && <Possession className="h-2 w-1.5" />}
    </span>
  )
}

function TeamLine({ side, game, star }: { side: Side; game: Game; star?: boolean }) {
  return (
    <div className="flex h-[26px] items-center gap-2.5">
      <Logo src={side.logo} />
      <div className={clsx('flex min-w-0 flex-1 items-center justify-between gap-2', hasLost(game, side) && 'opacity-50')}>
        <TeamName side={side} game={game} star={star} />
        {game.state !== 'pre' && <b className="display text-points">{side.score}</b>}
      </div>
    </div>
  )
}

/** A game in any list. `dated` adds the day when the list mixes days. `star={false}` where every game is a followed team's. */
export function GameRow({ game, dated, star }: { game: Game; dated?: boolean; star?: boolean }) {
  const status = rowStatus(game, dated)
  return (
    <Link to={gameHref(game)} className="grid break-inside-avoid grid-cols-[minmax(0,1fr)_96px] items-center border-b border-line py-2.5 hover:border-ink">
      <div className="grid grid-cols-1 gap-1">
        <TeamLine side={game.away} game={game} star={star} />
        <TeamLine side={game.home} game={game} star={star} />
      </div>
      <div className="pl-2 text-right leading-snug">
        <Status {...status} />
        {status.meta && <div className="truncate text-small text-mute">{status.meta}</div>}
      </div>
    </Link>
  )
}

/** A game on one line, for the schedule on wide screens. */
export function ScheduleRow({ game }: { game: Game }) {
  const status = rowStatus(game)
  return (
    <Link to={gameHref(game)} className="grid h-[47px] break-inside-avoid grid-cols-[82px_minmax(0,1fr)_minmax(0,1fr)_78px] items-center gap-2 border-b border-line hover:border-ink">
      <Status {...status} />
      {[game.away, game.home].map((side) => (
        <span key={side.id} className={clsx('flex min-w-0 items-center gap-2 pr-2', hasLost(game, side) && 'opacity-50')}>
          <Logo src={side.logo} />
          <TeamName side={side} game={game} />
          {game.state !== 'pre' && <b className="display ml-auto text-row">{side.score}</b>}
        </span>
      ))}
      <span className="truncate text-right text-small text-mute">{status.meta}</span>
    </Link>
  )
}
