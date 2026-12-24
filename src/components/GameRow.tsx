import clsx from 'clsx'
import { Link } from 'react-router'
import { hasLost, hasPossession, type Game, type Side } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { rowStatus } from '@/lib/gameText'
import { FollowingStar, Logo, Possession } from './ui'

export const gameHref = (g: Pick<Game, 'league' | 'id'>) => `/${g.league}/game/${g.id}`

/** A college ranking, small and quiet before the name. */
export const Rank = ({ side }: { side: Side }) => (side.rank ? <span className="shrink-0 font-text text-caption leading-none font-medium text-mute">{side.rank}</span> : null)

function TeamName({ side, game }: { side: Side; game: Game }) {
  const { isFav } = useFavorites()
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <Rank side={side} />
      <span className="display truncate text-row">{side.name}</span>
      {isFav(game.league, side.id) && <FollowingStar />}
      {hasPossession(game, side) && <Possession className="h-2 w-1.5" />}
    </span>
  )
}

function TeamLine({ side, game }: { side: Side; game: Game }) {
  return (
    <div className="flex h-[26px] items-center gap-2.5">
      <Logo src={side.logo} />
      <div className={clsx('flex min-w-0 flex-1 items-center justify-between gap-2', hasLost(game, side) && 'opacity-50')}>
        <TeamName side={side} game={game} />
        {game.state !== 'pre' && <b className="display text-points">{side.score}</b>}
      </div>
    </div>
  )
}

/** A game in any list. `dated` adds the day when the list mixes days. */
export function GameRow({ game, dated }: { game: Game; dated?: boolean }) {
  const { status, meta } = rowStatus(game, dated)
  return (
    <Link to={gameHref(game)} className="grid break-inside-avoid grid-cols-[minmax(0,1fr)_92px] items-center border-b border-line py-2.5 hover:border-ink">
      <div className="grid gap-1">
        <TeamLine side={game.away} game={game} />
        <TeamLine side={game.home} game={game} />
      </div>
      <div className="pl-3 text-right leading-snug">
        <div className="font-semibold">{status}</div>
        {meta && <div className="truncate text-small text-mute">{meta}</div>}
      </div>
    </Link>
  )
}

/** A game on one line, for the schedule on wide screens. */
export function ScheduleRow({ game }: { game: Game }) {
  const { status, meta } = rowStatus(game)
  return (
    <Link to={gameHref(game)} className="grid h-[47px] break-inside-avoid grid-cols-[60px_minmax(0,1fr)_minmax(0,1fr)_84px] items-center gap-2.5 border-b border-line hover:border-ink">
      <span className="font-semibold whitespace-nowrap">{status}</span>
      {[game.away, game.home].map((side) => (
        <span key={side.id} className={clsx('flex min-w-0 items-center gap-2 pr-2', hasLost(game, side) && 'opacity-50')}>
          <Logo src={side.logo} />
          <TeamName side={side} game={game} />
          {game.state !== 'pre' && <b className="display ml-auto text-row">{side.score}</b>}
        </span>
      ))}
      <span className="truncate text-right text-small text-mute">{meta}</span>
    </Link>
  )
}
