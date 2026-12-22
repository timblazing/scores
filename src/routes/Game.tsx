import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { useState, type ReactNode } from 'react'
import { useParams } from 'react-router'
import { BoxScore } from '@/components/game/BoxScore'
import { Leaders, TeamStatsCompare } from '@/components/game/Compare'
import { CurrentDrive, Field } from '@/components/game/Field'
import { Hero } from '@/components/game/Hero'
import { Injuries, LastFive, SeasonSeries } from '@/components/game/History'
import { Matchup, OddsCard } from '@/components/game/Odds'
import { Plays } from '@/components/game/Plays'
import { GameInfo, LineScore, ScoringSummary } from '@/components/game/Summary'
import { WinChart } from '@/components/game/WinChart'
import { ErrorState, Tabs } from '@/components/ui'
import { getSummary, type Game, type LeagueId } from '@/lib/espn'
import { liveDrive, type LiveDrive } from '@/lib/football'

type Any = any
type Tab = 'game' | 'box' | 'plays' | 'stats'

const pad = 'px-3 lg:px-0'

export function GamePage() {
  const { league, id } = useParams() as { league: LeagueId; id: string }
  const q = useQuery({
    queryKey: ['summary', league, id],
    queryFn: () => getSummary(league, id),
    refetchInterval: (query) => (query.state.data?.game.state === 'in' ? 15_000 : false),
  })
  const [tab, setTab] = useState<Tab>('game')

  if (q.isPending)
    return (
      <div className={clsx('space-y-3 py-3 lg:space-y-4 lg:py-6', pad)} aria-busy="true" aria-label="Loading">
        <div className="h-[142px] animate-pulse rounded-card bg-panel" />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-72 animate-pulse rounded-card bg-panel" />
          <div className="h-72 animate-pulse rounded-card bg-panel" />
        </div>
      </div>
    )
  if (q.isError)
    return (
      <div className={clsx('py-6', pad)}>
        <ErrorState error={q.error} retry={q.refetch} />
      </div>
    )

  const { game, raw } = q.data
  const started = game.state !== 'pre'
  const drive = liveDrive(raw, game)
  const tabs: { value: Tab; label: string }[] = [
    { value: 'game', label: 'Game' },
    { value: 'box', label: 'Box score' },
    { value: 'plays', label: game.league === 'nba' ? 'Plays' : 'Drives' },
    { value: 'stats', label: 'Team stats' },
  ]

  return (
    <div className="pb-8 lg:pt-6">
      <div className={clsx('space-y-3 pt-3 lg:space-y-4 lg:pt-0', pad)}>
        <Hero game={game} drive={drive} />
        {drive && <Field game={game} drive={drive} />}
      </div>
      {started && (
        <div className={clsx('sticky top-bar z-20 mt-2 bg-ground/90 backdrop-blur-xl', pad)}>
          <Tabs value={tab} onChange={setTab} options={tabs} className="!px-0" />
        </div>
      )}
      <div className={clsx('pt-3 lg:pt-4', pad)}>
        {!started && <Preview raw={raw} game={game} />}
        {started && tab === 'game' && <Gamecast raw={raw} game={game} drive={drive} />}
        {started && tab === 'box' && <BoxScore raw={raw} game={game} />}
        {started && tab === 'plays' && <Plays raw={raw} game={game} />}
        {started && tab === 'stats' && <TeamStatsCompare raw={raw} game={game} />}
      </div>
    </div>
  )
}

const Columns = ({ left, right }: { left: ReactNode; right: ReactNode }) => (
  <div className="grid gap-3 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start lg:gap-4">
    <div className="min-w-0 space-y-3 lg:space-y-4">{left}</div>
    <div className="min-w-0 space-y-3 lg:space-y-4">{right}</div>
  </div>
)

function Preview({ raw, game }: { raw: Any; game: Game }) {
  return (
    <Columns
      left={
        <>
          <Matchup raw={raw} game={game} />
          <Leaders raw={raw} game={game} title="Season leaders" />
          <Injuries raw={raw} game={game} />
        </>
      }
      right={
        <>
          <LastFive raw={raw} game={game} />
          <SeasonSeries raw={raw} game={game} />
          <GameInfo raw={raw} game={game} />
        </>
      }
    />
  )
}

function Gamecast({ raw, game, drive }: { raw: Any; game: Game; drive?: LiveDrive }) {
  return (
    <Columns
      left={
        <>
          <LineScore game={game} />
          {drive && <CurrentDrive drive={drive} />}
          <WinChart raw={raw} game={game} />
          <ScoringSummary raw={raw} game={game} />
        </>
      }
      right={
        <>
          <TeamStatsCompare raw={raw} game={game} limit={7} />
          <Leaders raw={raw} game={game} title="Game leaders" />
          <OddsCard game={game} />
          <SeasonSeries raw={raw} game={game} />
          <GameInfo raw={raw} game={game} />
        </>
      }
    />
  )
}
