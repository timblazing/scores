import { useQuery } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { useParams } from 'react-router'
import { Duel, DuelLoading } from '@/components/Duel'
import { BoxScore } from '@/components/game/BoxScore'
import { Leaders, TeamStats } from '@/components/game/Compare'
import { Drives, Scoring } from '@/components/game/Drives'
import { GameInfo } from '@/components/game/GameInfo'
import { Injuries, LastFive, SeasonSeries } from '@/components/game/History'
import { Odds } from '@/components/game/Odds'
import { Plays } from '@/components/game/Plays'
import { WinChart } from '@/components/game/WinChart'
import { PageTop } from '@/components/PageTop'
import { ErrorState, Loading, TabBar, Tabs } from '@/components/ui'
import { getSummary, type Game, type LeagueId } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { liveDrive } from '@/lib/football'
import { QUIET_SKY } from '@/lib/skies'
import { gameSky } from '../../shared/sky'

type Any = any
type Tab = 'game' | 'box' | 'plays' | 'stats'

const TABS: { value: Tab; label: string }[] = [
  { value: 'game', label: 'Game' },
  { value: 'box', label: 'Box score' },
  { value: 'plays', label: 'Plays' },
  { value: 'stats', label: 'Team stats' },
]

export function GamePage() {
  const { league, id } = useParams() as { league: LeagueId; id: string }
  return <GameView key={`${league}:${id}`} league={league} id={id} />
}

const MINUTE = 60_000

/** Every 15 seconds while it's live, and each minute around the start. */
function refetchMs(game: Game | undefined) {
  if (game?.state === 'in') return 15_000
  return game?.state === 'pre' && new Date(game.date).getTime() - Date.now() < 10 * MINUTE ? MINUTE : false
}

function GameView({ league, id }: { league: LeagueId; id: string }) {
  const { favs } = useFavorites()
  const q = useQuery({ queryKey: ['summary', league, id], queryFn: () => getSummary(league, id), refetchInterval: (query) => refetchMs(query.state.data?.game) })
  const [tab, setTab] = useState<Tab>('game')

  if (!q.data)
    return (
      <>
        <PageTop sky={QUIET_SKY}>{q.isPending && <DuelLoading />}</PageTop>
        {q.isError ? (
          <ErrorState error={q.error} retry={q.refetch} />
        ) : (
          <div className="mt-12">
            <Loading />
          </div>
        )}
      </>
    )

  const { game, raw } = q.data
  const drive = liveDrive(raw, game)
  // Football's summary keeps the down with the drive.
  const shown = drive?.downDistance ? { ...game, situation: { ...game.situation, downDistance: drive.downDistance } } : game

  return (
    <>
      <PageTop sky={gameSky(game, favs)}>
        <h1 className="sr-only">
          {game.away.name} at {game.home.name}
        </h1>
        <Duel game={shown} own />
      </PageTop>
      {game.state === 'pre' ? (
        <div className="mt-8 lg:mt-12">
          <Preview raw={raw} game={game} />
        </div>
      ) : (
        <>
          <TabBar>
            <Tabs label="Game sections" value={tab} onChange={setTab} options={TABS} />
          </TabBar>
          {tab === 'game' && <Gamecast raw={raw} game={game} />}
          {tab === 'box' && <BoxScore raw={raw} game={game} />}
          {tab === 'plays' && <Plays raw={raw} game={game} drive={drive} />}
          {tab === 'stats' && <TeamStats raw={raw} game={game} />}
        </>
      )}
    </>
  )
}

const Columns = ({ left, right }: { left: ReactNode; right: ReactNode }) => (
  <div className="grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
    <div className="min-w-0 space-y-8">{left}</div>
    <div className="min-w-0 space-y-8">{right}</div>
  </div>
)

function Preview({ raw, game }: { raw: Any; game: Game }) {
  return (
    <Columns
      left={
        <>
          <Odds raw={raw} game={game} />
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

function Gamecast({ raw, game }: { raw: Any; game: Game }) {
  return (
    <div className="space-y-5">
      <WinChart raw={raw} game={game} />
      <Columns
        left={
          <>
            {game.league === 'nba' ? <Scoring raw={raw} game={game} /> : <Drives raw={raw} game={game} />}
            <Leaders raw={raw} game={game} title="Leaders" />
          </>
        }
        right={
          <>
            {game.league !== 'nba' && <Scoring raw={raw} game={game} />}
            <Odds raw={raw} game={game} />
            <SeasonSeries raw={raw} game={game} />
            <GameInfo raw={raw} game={game} />
          </>
        }
      />
    </div>
  )
}
