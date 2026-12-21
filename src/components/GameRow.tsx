import clsx from 'clsx'
import { Link } from 'react-router'
import { hasPossession, type Game, type Side } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { time, todayYmd, ymd } from '@/lib/format'
import { Logo } from './ui'

export const gameKey = (g: Pick<Game, 'league' | 'id'>) => `${g.league}:${g.id}`

/** Live clock without ESPN's dash: "2:14 - 4th" → "2:14 · 4th". */
export const liveClock = (g: Game) => g.shortDetail.replace(/ - /, ' · ')

function TeamLine({ side, other, game }: { side: Side; other: Side; game: Game }) {
  const { isFav } = useFavorites()
  const lost = game.state === 'post' && Number(side.score) !== Number(other.score) && (side.winner === false || Number(side.score) < Number(other.score))
  return (
    <div className={clsx('flex h-[22px] items-center gap-2.5 text-[14px]', lost ? 'text-dim' : 'text-fg')}>
      <Logo src={side.logo} alt="" size={20} className={clsx(lost && 'opacity-60')} />
      <span className="flex min-w-0 items-center gap-1.5">
        {side.rank && <span className="font-mono text-[11px] text-faint">{side.rank}</span>}
        <span className="truncate">{side.name}</span>
        {isFav(game.league, side.id) && <span className="text-[9px] text-muted" aria-label="Following">★</span>}
        {hasPossession(game, side) && (
          <svg viewBox="0 0 6 8" aria-label="Has possession" className="h-2 w-1.5 shrink-0 fill-fg">
            <path d="M6 4 0 0v8z" />
          </svg>
        )}
      </span>
      {game.state === 'pre' ? (
        <span className="ml-auto font-mono text-[12px] text-faint">{side.record}</span>
      ) : (
        <span className="ml-auto font-mono text-[15px] font-medium tnum">{side.score ?? '-'}</span>
      )}
    </div>
  )
}

function Status({ game }: { game: Game }) {
  if (game.state === 'in')
    return (
      <>
        <span className="text-live">{liveClock(game)}</span>
        {game.situation?.downDistance && <span className="truncate text-[11px] text-faint">{game.situation.downDistance}</span>}
      </>
    )
  if (game.state === 'post') return <span className="text-fg-2">{game.shortDetail}</span>
  const day = ymd(new Date(game.date))
  const odd = /postponed|canceled|delayed/i.test(game.detail)
  return (
    <>
      {day !== todayYmd() && !odd && (
        <span className="text-[11px] text-faint">{new Date(game.date).toLocaleDateString(undefined, { weekday: 'short', month: 'numeric', day: 'numeric' })}</span>
      )}
      <span className="text-fg">{game.timeTBD ? 'TBD' : odd ? game.shortDetail : time(game.date)}</span>
      {game.broadcast && <span className="truncate text-[11px] text-faint">{game.broadcast.split(',')[0]}</span>}
    </>
  )
}

export function GameRow({ game, to }: { game: Game; to: string }) {
  return (
    <Link
      to={to}
      className="grid grid-cols-[1fr_76px] gap-3 rounded-[10px] py-[9px] pr-3.5 pl-4 transition-colors hover:bg-hover active:bg-raised sm:rounded-card sm:border sm:border-line sm:bg-surface sm:py-3 sm:shadow-card sm:hover:border-line-strong sm:hover:bg-surface"
    >
      <div className="min-w-0 space-y-0.5">
        <TeamLine side={game.away} other={game.home} game={game} />
        <TeamLine side={game.home} other={game.away} game={game} />
      </div>
      <div className="flex min-w-0 flex-col items-end justify-center gap-0.5 text-right font-mono text-[12px] text-muted">
        <Status game={game} />
      </div>
    </Link>
  )
}

/** A titled run of games: one card of rows on phones, a grid of game cards on wider screens. */
export function GameGroup({
  title,
  games,
  live,
  href,
  action,
}: {
  title?: string
  games: Game[]
  live?: boolean
  href: (g: Game) => string
  action?: React.ReactNode
}) {
  return (
    <section>
      {title && (
        <header className="flex items-center justify-between px-[18px] pt-4 pb-1.5 text-[12px] text-faint lg:px-1 lg:pb-2">
          <h2 className={clsx('flex items-center gap-1.5 font-medium', live && 'text-live')}>
            {live && <span className="size-1.5 animate-pulse rounded-full bg-live" />}
            {title}
          </h2>
          {action ?? <span className="font-mono">{games.length}</span>}
        </header>
      )}
      <div className="mx-3 divide-y divide-line rounded-card border border-line bg-surface px-1 shadow-card sm:grid sm:grid-cols-2 sm:gap-3 sm:divide-y-0 sm:border-0 sm:bg-transparent sm:px-0 sm:shadow-none lg:mx-0 lg:grid-cols-3">
        {games.map((g) => (
          <GameRow key={gameKey(g)} game={g} to={href(g)} />
        ))}
      </div>
    </section>
  )
}
