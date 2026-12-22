import clsx from 'clsx'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { hasLost, hasPossession, type Game, type Side } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { time, todayYmd, ymd } from '@/lib/format'
import { FollowingStar, LiveDot, Logo, Possession, SectionHeader } from './ui'

export const gameKey = (g: Game) => `${g.league}:${g.id}`

export const gameHref = (g: Game) => `/${g.league}/game/${g.id}`

/** Live clock without ESPN's dash: "2:14 - 4th" → "2:14 · 4th". */
export const liveClock = (g: Game) => g.shortDetail.replace(/ - /, ' · ')

/** A game's first listed channel. */
const channel = (g: Game) => g.broadcast?.split(',')[0]

const offSchedule = (g: Game) => /postponed|canceled|delayed/i.test(g.detail)

/** Start time before a game, or why there isn't one. */
function startTime(g: Game) {
  if (offSchedule(g)) return g.shortDetail
  return g.timeTBD ? 'TBD' : time(g.date)
}

/** A team's rank, name, following star and possession marker. */
function TeamName({ side, game }: { side: Side; game: Game }) {
  const { isFav } = useFavorites()
  return (
    <span className={clsx('flex min-w-0 items-center gap-1.5 text-body font-medium tracking-ui', hasLost(game, side) ? 'text-ink-soft' : 'text-ink')}>
      {side.rank && <span className="font-mono text-caption font-normal text-ink-faint">{side.rank}</span>}
      <span className="truncate">{side.name}</span>
      {isFav(game.league, side.id) && <FollowingStar />}
      {hasPossession(game, side) && <Possession className="h-2 w-1.5 shrink-0" />}
    </span>
  )
}

function Score({ side, game, className }: { side: Side; game: Game; className: string }) {
  return <span className={clsx('score ml-auto tracking-display', className, hasLost(game, side) ? 'text-ink-soft' : 'text-ink')}>{side.score ?? '-'}</span>
}

const Record = ({ side, className }: { side: Side; className?: string }) => (
  <span className={clsx('shrink-0 font-mono text-caption text-ink-faint tnum', className)}>{side.record}</span>
)

function LiveClock({ game }: { game: Game }) {
  return (
    <>
      <LiveDot />
      {liveClock(game)}
    </>
  )
}

/* ---------- game card ---------- */

function CardTeam({ side, game }: { side: Side; game: Game }) {
  return (
    <div className="flex h-8 items-center gap-2.5">
      <Logo src={side.logo} alt="" size={28} className={clsx(hasLost(game, side) && 'opacity-60')} />
      <span className="flex min-w-0 items-baseline gap-2">
        <TeamName side={side} game={game} />
        {side.record && game.state !== 'in' && <Record side={side} />}
      </span>
      {game.state !== 'pre' && <Score side={side} game={game} className="text-score" />}
    </div>
  )
}

/** Start time, with the day in front unless it's today. */
function kickoff(game: Game) {
  if (offSchedule(game) || ymd(new Date(game.date)) === todayYmd()) return startTime(game)
  const day = new Date(game.date).toLocaleDateString(undefined, { weekday: 'short', month: 'numeric', day: 'numeric' })
  return `${day} · ${startTime(game)}`
}

/** The card's top row: status on the left, channel or down and distance on the right. */
function CardStatus({ game }: { game: Game }) {
  const { state } = game
  const meta = state === 'in' ? (game.situation?.downDistance ?? channel(game)) : state === 'pre' ? channel(game) : undefined
  return (
    <header className="flex items-center justify-between gap-3 font-mono text-caption tnum">
      <span className={clsx('flex min-w-0 items-center gap-1.5 truncate', { in: 'text-live', pre: 'text-ink-muted', post: 'text-ink-soft' }[state])}>
        {state === 'in' && <LiveClock game={game} />}
        {state === 'pre' && kickoff(game)}
        {state === 'post' && game.shortDetail}
      </span>
      {meta && <span className="truncate text-ink-faint">{meta}</span>}
    </header>
  )
}

function GameCard({ game }: { game: Game }) {
  return (
    <Link to={gameHref(game)} className="flex flex-col gap-3 rounded-card border border-line bg-panel px-[18px] pt-4 pb-3.5 hover:border-line-strong">
      <CardStatus game={game} />
      <div className="flex flex-col gap-1">
        <CardTeam side={game.away} game={game} />
        <CardTeam side={game.home} game={game} />
      </div>
    </Link>
  )
}

/** The grid game cards sit in: one column on phones, two on tablets, four on desktop. */
export const cardGrid = 'grid gap-2 px-3 sm:grid-cols-2 sm:gap-[15px] lg:grid-cols-4 lg:px-0'

/** A titled run of games: a section heading over a grid of game cards. */
export function GameGroup({ title, games, live, action }: { title: string; games: Game[]; live?: boolean; action?: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 lg:gap-5">
      <SectionHeader title={title} action={action} live={live} />
      <div className={cardGrid}>
        {games.map((g) => (
          <GameCard key={gameKey(g)} game={g} />
        ))}
      </div>
    </section>
  )
}

/* ---------- schedule row ---------- */

function RowTeam({ side, game }: { side: Side; game: Game }) {
  return (
    <div className="flex h-7 items-center gap-2.5">
      <Logo src={side.logo} alt="" size={24} className={clsx(hasLost(game, side) && 'opacity-60')} />
      <TeamName side={side} game={game} />
      {game.state === 'pre' ? <Record side={side} className="ml-auto" /> : <Score side={side} game={game} className="text-[20px]" />}
    </div>
  )
}

/** One matchup on the schedule: the two teams on the left, status and channel on the right. */
export function ScheduleRow({ game }: { game: Game }) {
  const { state } = game
  return (
    <Link to={gameHref(game)} className="flex items-center gap-4 rounded-card border border-line bg-panel py-3 pr-4 pl-[18px] hover:border-line-strong">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <RowTeam side={game.away} game={game} />
        <RowTeam side={game.home} game={game} />
      </div>
      <div className="flex w-[104px] shrink-0 flex-col items-end justify-center gap-1 self-stretch border-l border-line pl-4 text-right font-mono text-caption">
        <span className={clsx('inline-flex items-center gap-1.5 whitespace-nowrap', state === 'in' ? 'text-live' : 'text-ink-soft')}>
          {state === 'in' && <LiveClock game={game} />}
          {state === 'pre' && startTime(game)}
          {state === 'post' && game.shortDetail}
        </span>
        {state !== 'post' && channel(game) && <span className="max-w-full truncate text-ink-faint">{channel(game)}</span>}
      </div>
    </Link>
  )
}
