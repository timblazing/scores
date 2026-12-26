import clsx from 'clsx'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { hasLost, hasPossession, type Game, type Side } from '@/lib/espn'
import { topStatus } from '@/lib/gameText'
import { gameHref, Live, Rank } from './GameRow'
import { Logo, Possession } from './ui'

/** Scores beside the logos with the names under them on phones; one line on desktop. */
const layout = clsx(
  'grid grid-cols-[auto_auto_minmax(0,1fr)_minmax(0,1fr)_auto_auto] items-center gap-x-3 [grid-template-areas:"al_as_st_st_hs_hl"_"an_an_an_hn_hn_hn"_"ln_ln_ln_ln_ln_ln"] max-[359px]:gap-x-1.5',
  'lg:grid-cols-[auto_minmax(0,1fr)_auto_190px_auto_minmax(0,1fr)_auto] lg:gap-x-4 lg:[grid-template-areas:"al_an_as_st_hs_hn_hl"] xl:grid-cols-[auto_minmax(0,1fr)_auto_230px_auto_minmax(0,1fr)_auto] xl:gap-x-5',
)

/** The scoreboard: the game at the top of a page. On its own page the teams link to theirs; elsewhere it opens the game. */
export function Duel({ game, own }: { game: Game; own?: boolean }) {
  const { status, detail, channel } = topStatus(game, own)
  const live = game.state === 'in'
  // The line under a phone's scoreboard needs something on its left. A live game's own page says the down by the field.
  const line = !(live && own) && !!detail
  const content = (
    <>
      <Team side={game.away} game={game} own={own} />
      <div className="text-center text-clock [grid-area:st]">
        {live ? <Live>{status}</Live> : <div className="display">{status}</div>}
        <div className="mt-2 text-body text-mute max-lg:hidden">{live ? (own ? channel : (detail ?? channel)) : [detail, channel].filter(Boolean).join(', ')}</div>
        {live && !own && !line && <div className="mt-2 truncate text-small text-mute lg:hidden">{channel}</div>}
      </div>
      <Team side={game.home} game={game} own={own} home />
      {line && (
        <div className="mt-3.5 flex justify-between gap-4 border-t border-line pt-3 [grid-area:ln] lg:hidden">
          <span className="font-semibold">{detail}</span>
          <span className="text-mute">{channel}</span>
        </div>
      )}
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

function Team({ side, game, own, home }: { side: Side; game: Game; own?: boolean; home?: boolean }) {
  const dim = hasLost(game, side) && 'opacity-50'
  const scored = game.state !== 'pre' && side.score != null
  // An NBA score needs the room a bigger logo would take on a phone.
  const small = [game.away, game.home].some((s) => (s.score?.length ?? 0) > 2)
  const timeouts = game.situation?.timeouts?.[home ? 'home' : 'away']
  const name = (children: ReactNode) =>
    own ? (
      <Link to={`/${game.league}/team/${side.id}`} className="hover:opacity-85">
        {children}
      </Link>
    ) : (
      children
    )
  return (
    <>
      <Logo src={side.logo} size={84} className={clsx('lg:size-[76px] xl:size-[84px]', small ? 'size-11 max-[359px]:size-10' : 'size-14 max-[359px]:size-11', home ? '[grid-area:hl]' : '[grid-area:al]')} />
      {scored && <b className={clsx('display', small ? 'text-title' : 'text-score max-[359px]:text-title', home ? '[grid-area:hs]' : '[grid-area:as]', dim)}>{side.score}</b>}
      <div className={clsx('min-w-0 max-lg:mt-2.5 max-lg:self-start', home ? 'text-right [grid-area:hn]' : '[grid-area:an]')}>
        <div className={clsx('flex items-center gap-2', home && 'flex-row-reverse', dim)}>
          {name(
            <span className="display block text-name">
              {side.rank && (
                <>
                  <Rank side={side} />{' '}
                </>
              )}
              {side.name}
            </span>,
          )}
          {hasPossession(game, side) && <Possession point={home ? 'right' : 'left'} className="h-[9px] w-[7px] lg:h-3.5 lg:w-[11px]" />}
        </div>
        <div className={clsx('mt-1 flex items-center gap-2.5 text-small text-mute lg:mt-1.5 lg:text-body', home && 'flex-row-reverse')}>
          {side.record && <span>{side.record}</span>}
          {timeouts != null && game.state === 'in' && game.period <= 4 && <Timeouts left={timeouts} />}
        </div>
      </div>
    </>
  )
}

/** Three marks, white for each timeout a football team still has. */
const Timeouts = ({ left }: { left: number }) => (
  <span role="img" aria-label={`${left} timeouts left`} className="flex gap-[3px]">
    {[1, 2, 3].map((n) => (
      <span key={n} className={clsx('h-[3px] w-3', n <= left ? 'bg-ink' : 'bg-quiet')} />
    ))}
  </span>
)

/** The space a game takes while it loads. */
export const DuelLoading = () => (
  <div aria-busy="true" aria-label="Loading" className="flex h-[152px] items-start justify-between lg:h-[84px]">
    {[0, 1].map((i) => (
      <div key={i} className={clsx('flex flex-col gap-3 lg:flex-row lg:items-center', i && 'items-end lg:flex-row-reverse')}>
        <div className="size-14 animate-pulse bg-line lg:size-[76px] xl:size-[84px]" />
        <div className="h-5 w-28 animate-pulse bg-line" />
      </div>
    ))}
  </div>
)
