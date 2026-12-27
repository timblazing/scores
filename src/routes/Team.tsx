import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { BarChart } from '@/components/BarChart'
import { gameHref } from '@/components/GameRow'
import { PageTop } from '@/components/PageTop'
import { buttonStyle, Empty, ErrorState, FitName, Heading, Headshot, injuryTone, Loading, Logo, PageTitle, PersonText, personRow, Section, Stats, Story, TabBar, Tabs, useFollow } from '@/components/ui'
import { getNews, getRoster, getTeamSchedule, hasLost, headshot, teamLogo, type Game, type LeagueId } from '@/lib/espn'
import type { Favorite } from '@/lib/favorites'
import { time, shortDate, ymd } from '@/lib/format'
import { QUIET_SKY } from '@/lib/skies'
import { useIsDesktop } from '@/lib/useMedia'
import { teamsSky } from '../../shared/teamSky'

type Any = any
type Tab = 'schedule' | 'roster' | 'news'

const useSeason = (league: LeagueId, id: string, type: '2' | '3') =>
  useQuery({ queryKey: ['schedule', league, id, type], queryFn: () => getTeamSchedule(league, id, type), staleTime: 60_000 })

export function TeamPage() {
  const { league, id } = useParams() as { league: LeagueId; id: string }
  return <Team key={`${league}:${id}`} league={league} id={id} />
}

function Team({ league, id }: { league: LeagueId; id: string }) {
  const regular = useSeason(league, id, '2')
  const post = useSeason(league, id, '3')
  const desktop = useIsDesktop()
  const [picked, setTab] = useState<Tab>()
  // The schedule has its own column on desktop.
  const tab = picked && !(desktop && picked === 'schedule') ? picked : desktop ? 'news' : 'schedule'

  if (!regular.data)
    return (
      <>
        <PageTop sky={QUIET_SKY} back={{}} />
        {regular.isError ? <ErrorState error={regular.error} retry={regular.refetch} /> : <Loading />}
      </>
    )

  const t = regular.data.team
  const name = league === 'cfb' ? t.location : t.name
  const fav: Favorite = { league, id, abbr: t.abbr, name: t.displayName }
  const games = [...regular.data.games, ...(post.data?.games ?? [])]
  const schedule = (
    <>
      <Schedule games={games} teamId={id} />
      {post.isError && <ErrorState error={post.error} retry={post.refetch} />}
    </>
  )
  const margins = <Margins games={games} teamId={id} />
  const tabs = (
    <Tabs
      label={t.displayName}
      value={tab}
      onChange={setTab}
      options={[...(desktop ? [] : [{ value: 'schedule' as const, label: 'Schedule' }]), ...(desktop ? NEWS_FIRST : [...NEWS_FIRST].reverse())]}
    />
  )
  const panel = (
    <>
      {tab === 'roster' && <Roster league={league} id={id} />}
      {tab === 'news' && <TeamNews league={league} id={id} />}
    </>
  )

  return (
    <>
      <PageTop sky={teamsSky([t.color])} back={{ action: <PhoneFollow fav={fav} /> }} className="items-center gap-[22px] max-lg:text-center lg:flex">
        <Logo src={teamLogo(league, t.abbr, 208, id)} size={104} className="size-[92px] max-lg:mx-auto max-lg:mb-2 lg:size-[104px]" />
        <div className="min-w-0">
          <PageTitle>{name}</PageTitle>
          <p className="mt-1 text-tab text-mute">{[t.record, t.standing].filter(Boolean).join(', ')}</p>
        </div>
        <FollowButton fav={fav} />
        <div className="max-lg:mt-[18px] lg:ml-auto">
          <Stats items={teamStats(games, id)} />
        </div>
      </PageTop>
      {desktop ? (
        <div className="mt-10 grid grid-cols-2 gap-column">
          <Section title="Schedule">{schedule}</Section>
          <div className="min-w-0">
            <div className="mb-8 empty:hidden">{margins}</div>
            <div className="border-b border-line pb-1">{tabs}</div>
            {panel}
          </div>
        </div>
      ) : (
        <>
          <TabBar>{tabs}</TabBar>
          {tab === 'schedule' && (
            <>
              {margins}
              <div className="mt-3.5 border-t border-line">{schedule}</div>
            </>
          )}
          {tab !== 'schedule' && <div className="border-t border-line">{panel}</div>}
        </>
      )}
    </>
  )
}

const NEWS_FIRST: { value: Tab; label: string }[] = [
  { value: 'news', label: 'News' },
  { value: 'roster', label: 'Roster' },
]

const FollowButton = ({ fav }: { fav: Favorite }) => <button type="button" {...useFollow(fav)} className={clsx(buttonStyle(), 'max-lg:hidden')} />
const PhoneFollow = ({ fav }: { fav: Favorite }) => <button type="button" {...useFollow(fav)} className="-m-2 p-2" />

/** A game from this team's side. */
function ours(g: Game, teamId: string) {
  const home = g.home.id === teamId
  const [us, opp] = home ? [g.home, g.away] : [g.away, g.home]
  return { home, us, opp, won: us.winner ?? hasLost(g, opp) }
}

/** Games with a result. Postponed ones have no score. */
const finished = (games: Game[], teamId: string) =>
  games
    .filter((g) => g.state === 'post' && g.home.score != null && g.away.score != null)
    .map((g) => {
      const { home, us, opp, won } = ours(g, teamId)
      return { g, home, opp, won, tied: Number(us.score) === Number(opp.score), scored: Number(us.score), allowed: Number(opp.score) }
    })

function teamStats(games: Game[], teamId: string) {
  const done = finished(games, teamId)
  if (!done.length) return []
  const scored = done.reduce((n, d) => n + d.scored, 0)
  const allowed = done.reduce((n, d) => n + d.allowed, 0)
  const result = (d: (typeof done)[number]) => (d.tied ? 'T' : d.won ? 'W' : 'L')
  const last = result(done[done.length - 1])
  const before = done.findLastIndex((d) => result(d) !== last)
  return [
    { label: 'Points a game', value: (scored / done.length).toFixed(1) },
    { label: 'Allowed a game', value: (allowed / done.length).toFixed(1) },
    { label: 'Margin', value: `${scored > allowed ? '+' : ''}${scored - allowed}` },
    { label: 'Streak', value: `${last}${done.length - 1 - before}` },
  ]
}

/** As many bars as a phone has room to label. */
const MOST_BARS = 14

function Margins({ games, teamId }: { games: Game[]; teamId: string }) {
  const desktop = useIsDesktop()
  const done = finished(games, teamId).slice(-MOST_BARS)
  if (done.length < 2) return null
  const chart = (
    <BarChart
      signed
      bars={done.map(({ g, home, opp, scored, allowed, won, tied }) => ({
        id: g.id,
        value: scored - allowed,
        title: `${tied ? 'Tied' : won ? 'Won' : 'Lost'} ${scored}–${allowed} ${home ? 'vs' : 'at'} ${opp.name}`,
        to: gameHref(g),
      }))}
    />
  )
  return desktop ? <Section title="Margin by game">{chart}</Section> : chart
}

/** Upcoming and past games shown before "Full schedule". */
const SOON = 3
const RECENT = 13

/** The live game, the next few, then results from the latest back. */
function Schedule({ games, teamId }: { games: Game[]; teamId: string }) {
  const [full, setFull] = useState(false)
  if (!games.length) return <Empty>No games scheduled.</Empty>
  const live = games.filter((g) => g.state === 'in')
  const next = games.filter((g) => g.state === 'pre')
  const past = games.filter((g) => g.state === 'post').reverse()
  const long = next.length > SOON || past.length > RECENT
  const shown = full || !long ? [...live, ...next, ...past] : [...live, ...next.slice(0, SOON), ...past.slice(0, RECENT)]
  return (
    <>
      <div className="divide-y divide-line">
        {shown.map((g) => (
          <ScheduleRow key={g.id} g={g} teamId={teamId} />
        ))}
      </div>
      {long && (
        <button type="button" aria-expanded={full} onClick={() => setFull(!full)} className="mt-1 py-2 font-semibold text-mute hover:text-ink">
          {full ? 'See less' : 'Full schedule'}
        </button>
      )}
    </>
  )
}

function ScheduleRow({ g, teamId }: { g: Game; teamId: string }) {
  const { home, us, opp, won } = ours(g, teamId)
  const live = g.state === 'in'
  const scored = us.score != null && opp.score != null
  const tied = us.score === opp.score
  return (
    <Link to={gameHref(g)} className="grid h-11 grid-cols-[52px_26px_minmax(0,1fr)_16px_74px] items-center gap-3">
      <span className={clsx('text-small', live ? 'font-semibold' : 'text-mute')}>{live ? 'Now' : shortDate(ymd(new Date(g.date)))}</span>
      <Logo src={opp.logo} size={26} />
      <FitName league={g.league} name={opp.name} abbr={opp.abbr} prefix={home ? '' : 'at '} />
      <b className={clsx('display text-right text-row', !tied && (won ? 'text-good' : 'text-bad'))}>{g.state === 'post' && scored && (tied ? 'T' : won ? 'W' : 'L')}</b>
      <b className={clsx('display text-right text-row whitespace-nowrap', g.state === 'pre' && 'text-mute')}>
        {g.state === 'pre' ? (g.timeTBD ? 'TBD' : time(g.date)) : scored ? `${us.score}–${opp.score}` : <span className="font-text text-small font-medium normal-case text-mute">{g.shortDetail}</span>}
      </b>
    </Link>
  )
}

const GROUPS: Record<string, string> = { offense: 'Offense', defense: 'Defense', specialTeam: 'Special teams' }

function Roster({ league, id }: { league: LeagueId; id: string }) {
  const q = useQuery({ queryKey: ['roster', league, id], queryFn: () => getRoster(league, id), staleTime: 10 * 60_000 })
  if (q.isPending) return <Loading rows={8} />
  if (q.isError) return <ErrorState error={q.error} retry={q.refetch} />
  const athletes: Any[] = q.data.athletes ?? []
  const groups: { name?: string; items: Any[] }[] = athletes[0]?.items ? athletes.map((g) => ({ name: GROUPS[g.position] ?? g.position, items: g.items })) : [{ items: athletes }]
  const coach = q.data.coach?.[0]
  if (!athletes.length) return <Empty>No roster yet.</Empty>

  return (
    <>
      {coach && (
        <p className="border-b border-line py-3 text-mute">
          Head coach{' '}
          <span className="font-semibold text-ink">
            {coach.firstName} {coach.lastName}
          </span>
        </p>
      )}
      {groups
        .filter((g) => g.items.length)
        .map((g) => (
          <section key={g.name ?? 'all'} className={clsx(g.name && 'pt-7')}>
            {g.name && <Heading title={g.name} />}
            {g.items.map((a) => (
              <Link key={a.id} to={`/${league}/player/${a.id}`} className={personRow}>
                <Headshot src={headshot(league, a.id, 80)} className="h-9 w-11" />
                <PersonText name={a.displayName} meta={[a.jersey && `#${a.jersey}`, a.position?.displayName, a.displayHeight, a.displayWeight].filter(Boolean).join(', ')} />
                {a.injuries?.length > 0 && <span className={clsx('text-small font-semibold', injuryTone(a.injuries[0].status))}>{a.injuries[0].status}</span>}
              </Link>
            ))}
          </section>
        ))}
    </>
  )
}

function TeamNews({ league, id }: { league: LeagueId; id: string }) {
  const q = useQuery({ queryKey: ['news', league, id], queryFn: () => getNews(league, id, 15), staleTime: 2 * 60_000 })
  if (q.isPending) return <Loading rows={4} />
  if (q.isError) return <ErrorState error={q.error} retry={q.refetch} />
  if (!q.data.length) return <Empty>No recent stories.</Empty>
  return (
    <div>
      {q.data.map((a) => (
        <Story key={a.id} {...a} />
      ))}
    </div>
  )
}
