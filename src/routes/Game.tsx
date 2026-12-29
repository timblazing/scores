import { useQuery } from '@tanstack/react-query'
import { useRef, useState, type ReactNode } from 'react'
import { useParams } from 'react-router'
import { Duel, DuelLoading } from '@/components/Duel'
import { BoxScore } from '@/components/game/BoxScore'
import { Leaders, TeamStats } from '@/components/game/Compare'
import { LatestPlays, ShotMap } from '@/components/game/Court'
import { Drive } from '@/components/game/Drive'
import { Drives, Scoring } from '@/components/game/Drives'
import { GameInfo } from '@/components/game/GameInfo'
import { Injuries, LastFive, SeasonSeries } from '@/components/game/History'
import { Odds } from '@/components/game/Odds'
import { Plays } from '@/components/game/Plays'
import { WinChart } from '@/components/game/WinChart'
import { PageTop } from '@/components/PageTop'
import { ErrorState, Loading, TabBar, Tabs } from '@/components/ui'
import { getSummary, isHalftime, type Game, type LeagueId } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { driveView } from '@/lib/football'
import { QUIET_SKY } from '@/lib/skies'
import { gameSky } from '../../shared/sky'

type Any = any
type Tab = 'game' | 'box' | 'plays' | 'stats'

const TABS: { value: Tab; label: string }[] = [
  { value: 'game', label: 'Game' },
  { value: 'box', label: 'Box score' },
  { value: 'plays', label: 'Play-by-play' },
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
  const top = useRef<HTMLDivElement>(null)
  /** From a link further down the page: the new section starts at its top. */
  const openTab = (next: Tab) => {
    setTab(next)
    top.current?.scrollIntoView()
  }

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
  return (
    <>
      <PageTop sky={gameSky(game, favs)}>
        <h1 className="sr-only">
          {game.away.name} at {game.home.name}
        </h1>
        <Duel game={game} own />
      </PageTop>
      {game.state === 'pre' ? (
        <div className="mt-8 lg:mt-12">
          <Preview raw={raw} game={game} />
        </div>
      ) : (
        <>
          <div ref={top}>
            <TabBar>
              <Tabs label="Game sections" value={tab} onChange={setTab} options={TABS} className="max-[359px]:gap-2" small />
            </TabBar>
          </div>
          {tab === 'game' && <Gamecast raw={raw} game={game} onPlays={() => openTab('plays')} />}
          {tab === 'box' && <BoxScore raw={raw} game={game} />}
          {tab === 'plays' && <Plays raw={raw} game={game} />}
          {tab === 'stats' && <TeamStats raw={raw} game={game} />}
        </>
      )}
    </>
  )
}

const Columns = ({ left, right }: { left: ReactNode; right: ReactNode }) => (
  <div className="grid gap-x-column gap-y-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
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

/** One column on phones, in the order the blocks are given; two on desktop. */
function Blocks({ blocks }: { blocks: { column: 'left' | 'right'; block: ReactNode }[] }) {
  return (
    <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-x-column">
      {(['left', 'right'] as const).map((column) => (
        <div key={column} className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-8">
          {blocks.map((b, i) =>
            b.column === column ? (
              <div key={i} className="min-w-0 empty:hidden" style={{ order: i }}>
                {b.block}
              </div>
            ) : null,
          )}
        </div>
      ))}
    </div>
  )
}

/** Live: what's happening now, then the rest. Otherwise the win chance leads. */
function Gamecast({ raw, game, onPlays }: { raw: Any; game: Game; onPlays: () => void }) {
  const drive = driveView(raw, game)
  const nba = game.league === 'nba'
  const playing = game.state === 'in' && !isHalftime(game)
  const lead = drive || (nba && playing)
  const chance = <WinChart raw={raw} game={game} />
  const scoring = <Scoring raw={raw} game={game} />
  const more: { column: 'left' | 'right'; block: ReactNode }[] = [
    { column: 'left', block: !nba && <Drives raw={raw} game={game} /> },
    { column: 'right', block: <Leaders raw={raw} game={game} title="Leaders" /> },
    { column: 'left', block: <Odds raw={raw} game={game} /> },
    { column: 'right', block: <SeasonSeries raw={raw} game={game} /> },
    { column: 'right', block: <GameInfo raw={raw} game={game} /> },
  ]
  return (
    <Blocks
      blocks={
        lead
          ? [
              { column: 'left', block: drive ? <Drive game={game} drive={drive} /> : <ShotMap raw={raw} game={game} /> },
              { column: 'left', block: nba && <LatestPlays raw={raw} game={game} onAll={onPlays} /> },
              { column: 'right', block: chance },
              { column: 'right', block: scoring },
              ...more,
            ]
          : [{ column: 'left', block: chance }, { column: 'right', block: scoring }, { column: 'left', block: nba && <ShotMap raw={raw} game={game} title="Shots" /> }, ...more]
      }
    />
  )
}
