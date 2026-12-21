/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Article } from '@/components/Article'
import { Star } from 'lucide-react'
import { liveClock } from '@/components/GameRow'
import { Back, SplitView } from '@/components/Layout'
import { Card, Empty, ErrorState, FavButton, Headshot, Loading, Logo, Segmented, Tabs } from '@/components/ui'
import { getNews, getRoster, getTeamSchedule, headshot, teamLogo, type Game, type LeagueId } from '@/lib/espn'
import { toggleFavorite, useFavorites } from '@/lib/favorites'
import { dateTime, time } from '@/lib/format'
import { useIsDesktop } from '@/lib/useMedia'

type Any = any
type Tab = 'schedule' | 'roster' | 'news'

export function TeamPage() {
  const { league, id } = useParams() as { league: LeagueId; id: string }
  const team = useQuery({ queryKey: ['schedule', league, id, '2'], queryFn: () => getTeamSchedule(league, id, '2'), staleTime: 60_000 })
  const desktop = useIsDesktop()
  const [picked, setTab] = useState<Tab>('schedule')
  // The schedule has its own pane on desktop.
  const tab = desktop && picked === 'schedule' ? 'roster' : picked

  if (team.isPending) return <div className="p-4 lg:p-8"><Loading /></div>
  if (team.isError) return <div className="p-4 lg:p-8"><ErrorState error={team.error} retry={team.refetch} /></div>

  const t = team.data.team
  const games = team.data.games

  const list = (
    <div className="px-1.5 pt-4">
      <h2 className="px-3.5 pb-2 text-[12px] font-medium text-faint">Schedule</h2>
      <Schedule league={league} id={id} />
    </div>
  )

  const detail = (
    <div className="pb-10 lg:px-6 lg:pt-6 xl:px-9">
      <header className="relative overflow-hidden pt-safe max-lg:border-b max-lg:border-line max-lg:bg-sidebar">
        <div className="flex items-center justify-between px-3 pt-3 lg:hidden">
          <Back />
          <FavButton fav={{ league, id, abbr: t.abbr, name: t.displayName }} className="btn size-9" />
        </div>
        <div className="flex items-center gap-4 px-5 pt-2 pb-6 lg:gap-5 lg:px-0 lg:pt-0">
          <Logo src={teamLogo(league, t.abbr, 168, id)} alt={t.displayName} size={84} className="size-16 lg:size-[84px]" />
          <div className="min-w-0 flex-1">
            <div className="text-[13px] text-muted">{t.location}</div>
            <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.02em] lg:text-[30px]">{t.name}</h1>
            <div className="mt-0.5 font-mono text-[12px] text-faint">{[t.record, t.standing].filter(Boolean).join(' · ')}</div>
          </div>
          <FollowButton league={league} id={id} abbr={t.abbr} name={t.displayName} />
        </div>
      </header>
      <div className="space-y-4 max-lg:px-3 max-lg:pt-4">
        <NextGame games={games} teamId={id} />
        <Kpis games={games} teamId={id} />
        <Margins games={games} teamId={id} />
      </div>
      <div className={clsx('sticky z-20 mt-5 bg-bg/90 backdrop-blur-xl', 'top-[env(safe-area-inset-top)] lg:top-0')}>
        <Tabs
          value={tab}
          onChange={setTab}
          className="max-lg:px-4 lg:!px-0"
          options={[
            ...(desktop ? [] : [{ value: 'schedule' as const, label: 'Schedule' }]),
            { value: 'roster', label: 'Roster' },
            { value: 'news', label: 'News' },
          ]}
        />
      </div>
      <div className="pt-4 max-lg:px-3">
        {tab === 'schedule' && <Card><Schedule league={league} id={id} /></Card>}
        {tab === 'roster' && <Roster league={league} id={id} />}
        {tab === 'news' && <TeamNews league={league} id={id} />}
      </div>
    </div>
  )

  return <SplitView list={list} detail={detail} mobile="detail" />
}

function FollowButton({ league, id, abbr, name }: { league: LeagueId; id: string; abbr: string; name: string }) {
  const { isFav } = useFavorites()
  const on = isFav(league, id)
  return (
    <button
      onClick={() => toggleFavorite({ league, id, abbr, name })}
      aria-pressed={on}
      className="btn hidden h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium lg:inline-flex"
    >
      <Star size={14} fill={on ? 'currentColor' : 'none'} />
      {on ? 'Following' : 'Follow'}
    </button>
  )
}

const ours = (g: Game, teamId: string) => {
  const home = g.home.id === teamId
  return { home, us: home ? g.home : g.away, opp: home ? g.away : g.home }
}

function NextGame({ games, teamId }: { games: Game[]; teamId: string }) {
  const g = games.find((g) => g.state === 'in') ?? games.find((g) => g.state === 'pre')
  if (!g) return null
  const { home, us, opp } = ours(g, teamId)
  const live = g.state === 'in'
  return (
    <Link
      to={`/${g.league}/game/${g.id}`}
      className={clsx('flex items-center gap-3 rounded-card border bg-surface px-4 py-3 shadow-card transition-colors hover:bg-hover', live ? 'border-live/40' : 'border-line')}
    >
      <span className={clsx('flex items-center gap-1.5 text-[12px] font-medium', live ? 'text-live' : 'text-faint')}>
        {live && <span className="size-1.5 animate-pulse rounded-full bg-live" />}
        {live ? 'Live' : 'Next'}
      </span>
      <span className="text-[13px] text-faint">{home ? 'vs' : '@'}</span>
      <Logo src={opp.logo} alt="" size={22} />
      <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{opp.displayName}</span>
      <span className="font-mono text-[12px] text-muted">
        {live ? `${us.score}-${opp.score} · ${liveClock(g)}` : g.timeTBD ? 'TBD' : dateTime(g.date)}
      </span>
      <span className="btn hidden h-7 items-center rounded-md px-2.5 text-[12px] font-medium text-fg sm:inline-flex">{live ? 'Gamecast' : 'Preview'}</span>
    </Link>
  )
}

function finished(games: Game[], teamId: string) {
  return games.filter((g) => g.state === 'post').map((g) => {
    const { us, opp } = ours(g, teamId)
    const pf = Number(us.score)
    const pa = Number(opp.score)
    return { g, opp, pf, pa, won: us.winner ?? pf > pa }
  })
}

function Kpis({ games, teamId }: { games: Game[]; teamId: string }) {
  const done = finished(games, teamId)
  if (!done.length) return null
  const pf = done.reduce((n, d) => n + d.pf, 0) / done.length
  const pa = done.reduce((n, d) => n + d.pa, 0) / done.length
  const last = done[done.length - 1].won
  let streak = 0
  for (let i = done.length - 1; i >= 0 && done[i].won === last; i--) streak++
  const items = [
    { label: 'Points / game', value: pf.toFixed(1) },
    { label: 'Allowed / game', value: pa.toFixed(1) },
    { label: 'Margin', value: `${pf - pa > 0 ? '+' : ''}${(pf - pa).toFixed(1)}`, tone: pf - pa > 0 ? 'text-win' : pf - pa < 0 ? 'text-live' : '' },
    { label: 'Streak', value: `${last ? 'W' : 'L'}${streak}` },
  ]
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((k) => (
        <div key={k.label} className="rounded-card border border-line bg-surface px-4 py-3 shadow-card">
          <div className="text-[12px] text-faint">{k.label}</div>
          <div className={clsx('mt-1 font-mono text-[26px] leading-none font-medium tracking-[-0.03em]', k.tone)}>{k.value}</div>
        </div>
      ))}
    </div>
  )
}

function Margins({ games, teamId }: { games: Game[]; teamId: string }) {
  const done = finished(games, teamId)
  if (done.length < 2) return null
  const margins = done.map((d) => d.pf - d.pa)
  const up = Math.max(3, ...margins)
  const down = Math.max(3, ...margins.map((m) => -m))
  const axis = (up / (up + down)) * 100
  return (
    <Card
      title="Margin by game"
      action={<span className="font-mono text-[11px] text-faint">+{up} / −{down}</span>}
    >
      <div className="flex h-32 items-stretch gap-1 px-4 pb-4 lg:h-36">
        {done.map(({ g, opp, pf, pa, won }) => {
          const h = (Math.abs(pf - pa) / (up + down)) * 100
          return (
            <Link
              key={g.id}
              to={`/${g.league}/game/${g.id}`}
              title={`${won ? 'W' : 'L'} ${pf}-${pa} ${ours(g, teamId).home ? 'vs' : '@'} ${opp.abbr}`}
              className="group relative flex-1"
            >
              <span className="absolute inset-x-0 h-px bg-line" style={{ top: `${axis}%` }} />
              <span
                className={clsx('absolute inset-x-[15%] rounded-[3px] transition-opacity group-hover:opacity-100', won ? 'bg-fg opacity-85' : 'bg-[#4a4a4a]')}
                style={won ? { bottom: `${100 - axis}%`, height: `${Math.max(h, 1.5)}%` } : { top: `${axis}%`, height: `${Math.max(h, 1.5)}%` }}
              />
            </Link>
          )
        })}
      </div>
    </Card>
  )
}

function Schedule({ league, id }: { league: LeagueId; id: string }) {
  const [type, setType] = useState<'2' | '3'>('2')
  const q = useQuery({ queryKey: ['schedule', league, id, type], queryFn: () => getTeamSchedule(league, id, type), staleTime: 60_000 })
  if (q.isPending) return <Loading rows={6} />
  if (q.isError) return <ErrorState error={q.error} retry={q.refetch} />
  const games = q.data.games
  return (
    <div className="space-y-2">
      <Segmented
        className="mx-2 lg:mx-2.5"
        value={type}
        onChange={setType}
        options={[
          { value: '2', label: 'Regular season' },
          { value: '3', label: 'Postseason' },
        ]}
      />
      {!games.length ? (
        <p className="px-4 py-6 text-center text-[13px] text-faint">No {type === '3' ? 'postseason ' : ''}games scheduled.</p>
      ) : (
        <ul className="p-1">
          {games.map((g) => (
            <ScheduleRow key={g.id} g={g} teamId={id} />
          ))}
        </ul>
      )}
    </div>
  )
}

function ScheduleRow({ g, teamId }: { g: Game; teamId: string }) {
  const home = g.home.id === teamId
  const us = home ? g.home : g.away
  const opp = home ? g.away : g.home
  const won = us.winner ?? Number(us.score) > Number(opp.score)
  return (
    <li>
      <Link
        to={`/${g.league}/game/${g.id}`}
        className={clsx('flex items-center gap-3 rounded-[10px] px-3 py-2 text-[14px] hover:bg-hover', g.state === 'in' && 'bg-raised shadow-[inset_0_0_0_1px_var(--color-line-strong)]')}
      >
        <span className="w-12 shrink-0 font-mono text-[11px] text-faint">
          {new Date(g.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
        </span>
        <span className="w-4 shrink-0 text-[12px] text-faint">{home ? 'vs' : '@'}</span>
        <Logo src={opp.logo} alt="" size={22} />
        <span className="min-w-0 flex-1 truncate font-medium">{opp.name}</span>
        {g.state === 'post' ? (
          <span className="font-mono text-[13px] text-fg-2">
            <span className={clsx('mr-1.5 font-medium', won ? 'text-win' : 'text-live')}>{won ? 'W' : 'L'}</span>
            {us.score}-{opp.score}
          </span>
        ) : g.state === 'in' ? (
          <span className="font-mono text-[12px] text-live">
            {us.score}-{opp.score} · {liveClock(g)}
          </span>
        ) : (
          <span className="font-mono text-[12px] text-muted">{g.timeTBD ? 'TBD' : time(g.date)}</span>
        )}
      </Link>
    </li>
  )
}

const GROUPS: Record<string, string> = { offense: 'Offense', defense: 'Defense', specialTeam: 'Special teams' }

function Roster({ league, id }: { league: LeagueId; id: string }) {
  const q = useQuery({ queryKey: ['roster', league, id], queryFn: () => getRoster(league, id), staleTime: 10 * 60_000 })
  if (q.isPending) return <Loading rows={8} />
  if (q.isError) return <ErrorState error={q.error} retry={q.refetch} />
  const athletes: Any[] = q.data.athletes ?? []
  const groups: { name?: string; items: Any[] }[] = athletes[0]?.items
    ? athletes.map((g) => ({ name: GROUPS[g.position] ?? g.position, items: g.items }))
    : [{ items: athletes }]
  const coach = q.data.coach?.[0]

  return (
    <div className="space-y-3">
      {coach && <p className="px-1 text-[13px] text-muted">Head coach: <span className="text-fg">{coach.firstName} {coach.lastName}</span></p>}
      {groups.map((g) => (
        <Card key={g.name ?? 'all'} title={g.name}>
          <ul className="grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0">
            {g.items.map((a) => (
              <li key={a.id} className="sm:border-b sm:border-line">
                <Link to={`/${league}/player/${a.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-raised/60">
                  <Headshot src={headshot(league, a.id, 40)} alt="" size={40} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-medium">
                      {a.displayName}
                      {a.injuries?.length > 0 && <span className="ml-1.5 text-[11px] font-semibold text-live">{a.injuries[0].status === 'Out' ? 'O' : a.injuries[0].status?.[0]}</span>}
                    </div>
                    <div className="text-[12px] text-muted">
                      {[a.jersey && `#${a.jersey}`, a.position?.abbreviation, a.displayHeight, a.displayWeight].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  )
}

function TeamNews({ league, id }: { league: LeagueId; id: string }) {
  const q = useQuery({ queryKey: ['news', league, id], queryFn: () => getNews(league, id, 15), staleTime: 2 * 60_000 })
  if (q.isPending) return <Loading rows={4} />
  if (q.isError) return <ErrorState error={q.error} retry={q.refetch} />
  if (!q.data.length) return <Empty>No recent stories.</Empty>
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {q.data.map((a) => (
        <Article key={a.id} a={a} />
      ))}
    </div>
  )
}
