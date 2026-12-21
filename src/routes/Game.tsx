/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { Check, Maximize2, Share } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { BoxScore } from '@/components/game/BoxScore'
import { chartPlays, Plays } from '@/components/game/Plays'
import {
  GameInfo,
  Injuries,
  LastFive,
  Leaders,
  LineScore,
  OddsCard,
  periodLabel,
  Predictor,
  ScoringSummary,
  SeasonSeries,
  TeamStatsCompare,
} from '@/components/game/sections'
import { WinChart } from '@/components/game/WinChart'
import { liveClock } from '@/components/GameRow'
import { Back } from '@/components/Layout'
import { Card, ErrorState, FavButton, Logo, Tabs } from '@/components/ui'
import { getSummary, hasPossession, LEAGUES, teamLogo, type Game, type LeagueId, type Side } from '@/lib/espn'
import { dateTime, readable, time } from '@/lib/format'

type Any = any
type Tab = 'game' | 'box' | 'plays' | 'stats'

export function GamePage() {
  const { league, id } = useParams() as { league: LeagueId; id: string }
  return <Gamecast league={league} id={id} />
}

/**
 * The whole game view. `pane` is the desktop Scores detail pane, which scrolls on its own;
 * otherwise it is the full game page (phones, shared links).
 */
export function Gamecast({ league, id, pane }: { league: LeagueId; id: string; pane?: boolean }) {
  const q = useQuery({
    queryKey: ['summary', league, id],
    queryFn: () => getSummary(league, id),
    refetchInterval: (query) => (query.state.data?.game.state === 'in' ? 15_000 : false),
  })
  const [tab, setTab] = useState<Tab>('game')
  const pad = pane ? 'px-6 xl:px-9' : 'px-4 lg:px-0'

  if (q.isPending)
    return (
      <div className={clsx('space-y-5 py-6', pad)} aria-busy="true" aria-label="Loading">
        <div className="h-4 w-64 animate-pulse rounded bg-surface" />
        <div className="h-28 animate-pulse rounded-card bg-surface" />
        <div className="grid gap-4 xl:grid-cols-2">
          <div className="h-72 animate-pulse rounded-card bg-surface" />
          <div className="h-72 animate-pulse rounded-card bg-surface" />
        </div>
      </div>
    )
  if (q.isError) return <div className={clsx('py-6', pad)}><ErrorState error={q.error} retry={q.refetch} /></div>

  const { game, raw } = q.data
  const started = game.state !== 'pre'
  const tabs: { value: Tab; label: string }[] = started
    ? [
        { value: 'game', label: 'Game' },
        { value: 'box', label: 'Box score' },
        { value: 'plays', label: game.league === 'nba' ? 'Plays' : 'Drives' },
        { value: 'stats', label: 'Team stats' },
      ]
    : [{ value: 'game', label: 'Preview' }]

  const plays = chartPlays(raw)
  const pl = (p: number) => periodLabel(league, p)
  const cols = pane ? 'xl:grid-cols-[1.15fr_1fr]' : 'lg:grid-cols-[1.15fr_1fr]'

  return (
    <div className={clsx('pb-8', pane ? 'pt-5' : 'pt-safe lg:pt-6')}>
      <div className={clsx('space-y-5 max-lg:pt-3', pad)}>
        <Meta game={game} pane={pane} />
        <Scoreboard game={game} />
        <Field game={game} raw={raw} />
      </div>
      <div className={clsx('sticky z-20 mt-4 bg-bg/90 backdrop-blur-xl', pane ? 'top-0' : 'top-[env(safe-area-inset-top)] lg:top-[52px]', pad)}>
        <Tabs value={tab} onChange={setTab} options={tabs} className="!px-0" />
      </div>
      <div className={clsx('pt-4', pad)}>
        {tab === 'game' && (
          <div className={clsx('grid gap-4 lg:items-start', cols)}>
            <div className="min-w-0 space-y-4">
              <div className="lg:hidden">
                <LineScore game={game} />
              </div>
              {game.state === 'in' && <div className="lg:hidden"><CurrentDrive raw={raw} game={game} /></div>}
              {started && (raw.winprobability?.length > 1 || plays.length > 1) && (
                <WinChart winprob={raw.winprobability ?? []} plays={plays} home={game.home} away={game.away} periodLabel={pl} />
              )}
              {game.state === 'in' && <div className="max-lg:hidden"><CurrentDrive raw={raw} game={game} /></div>}
              {!started && <Predictor raw={raw} game={game} />}
              <ScoringSummary raw={raw} game={game} />
              {!started && <Leaders raw={raw} game={game} title="Season leaders" />}
            </div>
            <div className="min-w-0 space-y-4">
              <div className="max-lg:hidden">
                <LineScore game={game} />
              </div>
              {started && <TeamStatsCompare raw={raw} game={game} limit={7} />}
              {started && <Leaders raw={raw} game={game} title="Game leaders" />}
              <OddsCard game={game} />
              <LastFive raw={raw} game={game} />
              <SeasonSeries raw={raw} game={game} />
              <Injuries raw={raw} game={game} />
              <GameInfo raw={raw} game={game} />
            </div>
          </div>
        )}
        {tab === 'box' && <BoxScore raw={raw} game={game} />}
        {tab === 'plays' && <Plays raw={raw} game={game} />}
        {tab === 'stats' && <TeamStatsCompare raw={raw} game={game} />}
      </div>
    </div>
  )
}

function Meta({ game, pane }: { game: Game; pane?: boolean }) {
  const o = game.odds
  const bits = [LEAGUES[game.league].name, game.note, game.venue, dateTime(game.date)].filter(Boolean)
  return (
    <div className="flex items-center gap-3">
      {!pane && <Back className="lg:hidden" />}
      <p className="min-w-0 flex-1 truncate text-[13px] text-muted max-lg:text-center">{bits.join(' · ')}</p>
      {o?.details && game.state !== 'post' && (
        <span className="hidden h-[22px] shrink-0 items-center gap-1.5 rounded-full border border-line-strong px-2 font-mono text-[11.5px] text-fg-2 sm:inline-flex">
          {o.details}
          {o.overUnder != null && <span className="text-faint">o/u {o.overUnder}</span>}
        </span>
      )}
      <ShareButton game={game} />
      {pane && (
        <Link to={`/${game.league}/game/${game.id}`} aria-label="Open game page" className="btn grid size-8 shrink-0 place-items-center rounded-lg text-muted hover:text-fg">
          <Maximize2 size={14} />
        </Link>
      )}
    </div>
  )
}

function ShareButton({ game }: { game: Game }) {
  const [copied, setCopied] = useState(false)
  const share = async () => {
    const url = `${location.origin}/${game.league}/game/${game.id}`
    const title = `${game.away.abbr} at ${game.home.abbr}`
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return navigator.share({ title, url }).catch(() => {})
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <button
      onClick={share}
      aria-label={copied ? 'Link copied' : 'Share game'}
      className="btn grid size-8 shrink-0 place-items-center rounded-lg text-muted hover:text-fg max-lg:size-9 max-lg:rounded-full"
    >
      {copied ? <Check size={14} /> : <Share size={14} />}
    </button>
  )
}

function Scoreboard({ game }: { game: Game }) {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
      <TeamSide side={game.away} other={game.home} game={game} align="left" />
      <Middle game={game} />
      <TeamSide side={game.home} other={game.away} game={game} align="right" />
    </div>
  )
}

function TeamSide({ side, other, game, align }: { side: Side; other: Side; game: Game; align: 'left' | 'right' }) {
  const lost = game.state === 'post' && (side.winner === false || Number(side.score) < Number(other.score))
  const right = align === 'right'
  return (
    <div className={clsx('flex min-w-0 items-center gap-3 lg:gap-4', right && 'flex-row-reverse')}>
      <Link
        to={`/${game.league}/team/${side.id}`}
        className={clsx('flex min-w-0 flex-col items-center gap-1.5 max-lg:w-[88px] lg:flex-row lg:gap-4', right && 'lg:flex-row-reverse lg:text-right')}
      >
        <Logo src={side.logo} alt={side.displayName} size={64} className={clsx('size-11 lg:size-16', lost && 'opacity-50')} />
        <div className="min-w-0 max-lg:text-center">
          <div className={clsx('truncate text-[14px] font-semibold tracking-[-0.02em] lg:text-[22px]', lost && 'text-muted')}>
            {side.rank && <span className="mr-1.5 font-mono text-[11px] font-normal text-faint lg:text-[13px]">{side.rank}</span>}
            {side.name}
          </div>
          <div className="font-mono text-[11px] text-faint lg:text-[13px]">{side.record}</div>
        </div>
      </Link>
      <FavButton fav={{ league: game.league, id: side.id, abbr: side.abbr, name: side.displayName }} size={14} className="-mx-1 p-1.5 max-lg:hidden" />
      {game.state !== 'pre' && (
        <span
          className={clsx(
            'relative font-mono text-[40px] leading-none font-medium tracking-[-0.04em] tnum lg:text-[64px]',
            right ? 'mr-auto' : 'ml-auto',
            lost ? 'text-dim' : 'text-fg',
          )}
        >
          {side.score}
          {hasPossession(game, side) && (
            <svg viewBox="0 0 6 8" aria-label="Has possession" className={clsx('absolute top-1/2 h-2.5 w-2 -translate-y-1/2 fill-fg', right ? '-left-4' : '-right-4')}>
              <path d={right ? 'M0 4 6 0v8z' : 'M6 4 0 0v8z'} />
            </svg>
          )}
        </span>
      )}
    </div>
  )
}

function Middle({ game }: { game: Game }) {
  const s = game.situation
  return (
    <div className="min-w-[92px] px-1 text-center lg:min-w-[120px] lg:px-6">
      {game.state === 'in' ? (
        <>
          <div className="flex items-center justify-center gap-1.5 font-mono text-[13px] font-medium text-live lg:text-[14px]">
            <span className="size-1.5 animate-pulse rounded-full bg-live" />
            {liveClock(game)}
          </div>
          {s?.downDistance && <div className="mt-1 text-[12px] text-fg-2 lg:text-[13px]">{s.downDistance}</div>}
          {s?.isRedZone && <div className="mt-1 text-[11px] font-medium text-live">Red zone</div>}
        </>
      ) : game.state === 'post' ? (
        <div className="font-mono text-[13px] text-fg-2 lg:text-[14px]">{game.shortDetail}</div>
      ) : (
        <>
          <div className="font-mono text-[16px] font-medium lg:text-[20px]">{game.timeTBD ? 'TBD' : time(game.date)}</div>
          <div className="mt-1 text-[12px] text-faint">{new Date(game.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</div>
        </>
      )}
      {game.broadcast && game.state !== 'post' && <div className="mt-1 truncate font-mono text-[11px] text-faint">{game.broadcast}</div>}
    </div>
  )
}

/* ---------- football field ---------- */

/** Where the ball and the first-down line sit, 0 (away goal line, left) to 100 (home goal line, right). */
function fieldSpot(game: Game) {
  const s = game.situation
  if (!s?.spot || !s.possessionId) return null
  const m = s.spot.match(/^([A-Za-z&]+)?\s*(\d+)$/)
  if (!m) return null
  const n = Number(m[2])
  const team = m[1]?.toUpperCase()
  const ball = !team || n === 50 ? 50 : team === game.away.abbr.toUpperCase() ? n : team === game.home.abbr.toUpperCase() ? 100 - n : null
  if (ball == null) return null
  const dir = s.possessionId === game.away.id ? 1 : -1
  const dist = s.downDistance?.match(/&\s*(\d+|Goal)/i)?.[1]
  const first = !dist ? undefined : /goal/i.test(dist) ? (dir > 0 ? 100 : 0) : Math.max(0, Math.min(100, ball + dir * Number(dist)))
  return { ball, first }
}

const fx = (yd: number) => `${8 + yd * 0.84}%`

function Field({ game, raw }: { game: Game; raw: Any }) {
  if (game.league === 'nba' || game.state !== 'in') return null
  const spot = fieldSpot(game)
  if (!spot) return null
  const drive = raw.drives?.current
  const endzone = (side: Side) => `color-mix(in srgb, ${readable(side.color)} 32%, #151515)`
  return (
    <div>
      <div
        className="relative grid h-[54px] grid-cols-[8%_repeat(10,1fr)_8%] overflow-hidden rounded-[10px] border border-line bg-[#151515]"
        role="img"
        aria-label={`Ball on ${game.situation?.spot}`}
      >
        <i className="grid place-items-center border-r border-[#262626]" style={{ background: endzone(game.away) }}>
          <span className="-rotate-90 font-mono text-[10px] font-medium tracking-widest text-fg/70">{game.away.abbr}</span>
        </i>
        {Array.from({ length: 10 }, (_, i) => (
          <i key={i} className="relative border-r border-[#262626] last:border-r-0">
            {i > 0 && <span className="absolute bottom-1 left-0 -translate-x-1/2 font-mono text-[9px] text-dim">{i <= 5 ? i * 10 : 100 - i * 10}</span>}
          </i>
        ))}
        <i className="grid place-items-center border-l border-[#262626]" style={{ background: endzone(game.home) }}>
          <span className="rotate-90 font-mono text-[10px] font-medium tracking-widest text-fg/70">{game.home.abbr}</span>
        </i>
        <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-accent" style={{ left: fx(spot.ball) }} />
        {spot.first != null && <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-warn" style={{ left: fx(spot.first) }} />}
        <span
          className="absolute top-1/2 h-[9px] w-[14px] -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-[#c58a4a] shadow-[0_0_0_3px_rgb(0_0_0/.5)]"
          style={{ left: fx(spot.ball) }}
        />
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-4 text-[12px]">
        <span className="min-w-0 truncate text-muted">{game.situation?.lastPlay}</span>
        <span className="shrink-0 font-mono text-[11px] text-faint">
          {[drive?.team?.abbreviation && `${drive.team.abbreviation} drive`, drive?.description].filter(Boolean).join(' · ') || `Ball on ${game.situation?.spot}`}
        </span>
      </div>
    </div>
  )
}

function CurrentDrive({ raw, game }: { raw: Any; game: Game }) {
  const d = raw.drives?.current
  const plays: Any[] = (d?.plays ?? []).slice(-6).reverse()
  if (!plays.length) return null
  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <Logo src={teamLogo(game.league, d.team?.abbreviation, 40, d.team?.id)} alt="" size={18} />
          Current drive
        </span>
      }
      action={d.description && <span className="font-mono text-[11px] text-faint">{d.description}</span>}
    >
      <ol className="divide-y divide-line px-4 pb-1.5">
        {plays.map((p) => (
          <li key={p.id} className="grid grid-cols-[64px_1fr] gap-3 py-2.5 text-[13px] leading-snug">
            <span className="pt-px font-mono text-[11.5px] text-faint">
              Q{p.period?.number} {p.clock?.displayValue}
            </span>
            <div className="min-w-0">
              {p.start?.downDistanceText && <div className="mb-0.5 text-[11.5px] text-faint">{p.start.downDistanceText}</div>}
              <div className={p.scoringPlay ? 'font-medium text-fg' : 'text-fg-2'}>{p.text}</div>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  )
}
