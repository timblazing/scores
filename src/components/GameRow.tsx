import clsx from 'clsx'
import { Link } from 'react-router'
import { hasPossession, type Game, type Side } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { time, todayYmd, ymd } from '@/lib/format'
import { Logo, SectionHeader } from './ui'

export const gameKey = (g: Pick<Game, 'league' | 'id'>) => `${g.league}:${g.id}`

/** Live clock without ESPN's dash: "2:14 - 4th" → "2:14 · 4th". */
export const liveClock = (g: Game) => g.shortDetail.replace(/ - /, ' · ')

/** One team in a game card: logo, name, record (hidden while live), score. After the final, the loser dims to ink-soft. */
function TeamLine({ side, other, game }: { side: Side; other: Side; game: Game }) {
  const { isFav } = useFavorites()
  const scored = game.state !== 'pre' && side.score != null && other.score != null
  const trailing = game.state === 'post' && scored && Number(side.score) < Number(other.score)
  return (
    <div className="flex h-8 items-center gap-2.5">
      <Logo src={side.logo} alt="" size={28} className={clsx(trailing && 'opacity-60')} />
      <span className="flex min-w-0 items-baseline gap-2">
        <span className={clsx('flex min-w-0 items-center gap-1.5 text-body font-medium tracking-ui', trailing ? 'text-ink-soft' : 'text-ink')}>
          {side.rank && <span className="font-mono text-caption font-normal text-ink-faint">{side.rank}</span>}
          <span className="truncate">{side.name}</span>
          {isFav(game.league, side.id) && <span className="text-[9px] text-ink-soft" aria-label="Following">★</span>}
          {hasPossession(game, side) && (
            <svg viewBox="0 0 6 8" aria-label="Has possession" className="h-2 w-1.5 shrink-0 fill-ink">
              <path d="M0 4 6 0v8z" />
            </svg>
          )}
        </span>
        {side.record && game.state !== 'in' && <span className="shrink-0 font-mono text-caption text-ink-faint tnum">{side.record}</span>}
      </span>
      {game.state !== 'pre' && (
        <span className={clsx('score ml-auto text-score tracking-display', trailing ? 'text-ink-soft' : 'text-ink')}>{side.score ?? '-'}</span>
      )}
    </div>
  )
}

/** The card's top row: status on the left (blue with a pulse when live), channel or situation on the right. */
function Status({ game }: { game: Game }) {
  const day = ymd(new Date(game.date))
  const odd = /postponed|canceled|delayed/i.test(game.detail)
  const status =
    game.state === 'in'
      ? liveClock(game)
      : game.state === 'post'
        ? game.shortDetail
        : `${day !== todayYmd() && !odd ? `${new Date(game.date).toLocaleDateString(undefined, { weekday: 'short', month: 'numeric', day: 'numeric' })} · ` : ''}${game.timeTBD ? 'TBD' : odd ? game.shortDetail : time(game.date)}`
  const meta = game.state === 'in' && game.situation?.downDistance ? game.situation.downDistance : game.state !== 'post' ? game.broadcast?.split(',')[0] : undefined
  return (
    <header className="flex items-center justify-between gap-3 font-mono text-caption tnum">
      <span className={clsx('flex min-w-0 items-center gap-1.5 truncate', game.state === 'in' ? 'text-live' : game.state === 'post' ? 'text-ink-soft' : 'text-ink-muted')}>
        {game.state === 'in' && <span className="size-1.5 shrink-0 rounded-full bg-live shadow-[0_0_8px_var(--color-live)]" />}
        {status}
      </span>
      {meta && <span className="truncate text-ink-faint">{meta}</span>}
    </header>
  )
}

/** A game card: status row over the two teams, away first. */
export function GameCard({ game, to }: { game: Game; to: string }) {
  return (
    <Link to={to} className="flex flex-col gap-3 rounded-card border border-line bg-panel px-[18px] pt-4 pb-3.5 hover:border-line-strong">
      <Status game={game} />
      <div className="flex flex-col gap-1">
        <TeamLine side={game.away} other={game.home} game={game} />
        <TeamLine side={game.home} other={game.away} game={game} />
      </div>
    </Link>
  )
}

/** The grid game cards sit in: one column on phones (8px apart), two on tablets, four on desktop (15px apart). */
export const cardGrid = 'grid gap-2 sm:grid-cols-2 sm:gap-[15px] lg:grid-cols-4'

/** A titled run of games: a section heading over a grid of game cards. */
export function GameGroup({
  title,
  games,
  live,
  href,
  action,
  className,
  columns,
}: {
  title?: string
  games: Game[]
  live?: boolean
  href: (g: Game) => string
  action?: React.ReactNode
  className?: string
  /** Override the grid. */
  columns?: string
}) {
  return (
    <section className={clsx('flex flex-col gap-3 lg:gap-5', className)}>
      {title && <SectionHeader title={title} action={action} live={live} />}
      <div className={columns ?? cardGrid}>
        {games.map((g) => (
          <GameCard key={gameKey(g)} game={g} to={href(g)} />
        ))}
      </div>
    </section>
  )
}
