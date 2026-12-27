import clsx from 'clsx'
import { useState } from 'react'
import type { Game } from '@/lib/espn'
import { gameKey } from '@/lib/scoresFeed'
import { useIsDesktop } from '@/lib/useMedia'
import { GameRow } from './GameRow'
import { Heading } from './ui'

export interface GameList {
  title: string
  games: Game[]
  /** The list mixes days, so each row says which. */
  dated?: boolean
  /** Every game is a followed team's, so none needs a star. */
  followed?: boolean
}

export const withGames = (lists: GameList[]) => lists.filter((l) => l.games.length)

/** Longer lists than this get the full width instead of a column. */
const COLUMN_ROWS = 12

const gameList = 'divide-y divide-line'
const threeColumns = 'game-grid'

/** One list across the full width, its rows three to a line on desktop. */
export const WideList = ({ title, games, dated, followed }: GameList) => (
  <section>
    <Heading title={title} />
    <div className={threeColumns}>
      {games.map((g) => (
        <GameRow key={gameKey(g)} game={g} dated={dated} star={!followed} />
      ))}
    </div>
  </section>
)

/** Lists in reading order, filling three columns on desktop. A long list gets a band of its own. */
export function GameLists({ lists }: { lists: GameList[] }) {
  if (lists.length === 1) return <WideList {...lists[0]} />
  const bands: GameList[][] = []
  for (const list of lists) {
    const band = bands.at(-1)
    if (list.games.length > COLUMN_ROWS || !band || band[0].games.length > COLUMN_ROWS) bands.push([list])
    else band.push(list)
  }
  return (
    <div className="space-y-8 lg:space-y-11">
      {bands.map((band) =>
        band.length === 1 ? (
          <WideList key={band[0].title} {...band[0]} />
        ) : (
          <div key={band[0].title} className={clsx('-mb-8 gap-x-column md:columns-2', band.length > 2 && 'lg:columns-3')}>
            {band.map((l) => (
              <section key={l.title} className="break-inside-avoid pb-8">
                <Heading title={l.title} />
                <div className={gameList}>
                  {l.games.map((g) => (
                    <GameRow key={gameKey(g)} game={g} dated={l.dated} star={!l.followed} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ),
      )}
    </div>
  )
}

/** Home's columns: one per sport, the first few games of each. */
export function SportColumns({ lists }: { lists: GameList[] }) {
  return (
    <div className={clsx('grid gap-x-column gap-y-8', lists.length > 1 && 'md:grid-cols-2 lg:grid-cols-3')}>
      {lists.map((l) => (
        <SportColumn key={l.title} {...l} wide={lists.length === 1} />
      ))}
    </div>
  )
}

function SportColumn({ title, games, dated, wide }: GameList & { wide: boolean }) {
  const desktop = useIsDesktop()
  const [open, setOpen] = useState(false)
  // Phones stack the sports, so each gets less room before the next one.
  const [most, shown] = desktop ? [wide ? 18 : 6, wide ? 18 : 6] : [4, 3]
  const long = games.length > most
  return (
    <section>
      <Heading
        title={title}
        note={
          long && (
            <button type="button" aria-expanded={open} aria-label={`${open ? 'See less' : 'See all'}, ${title}`} onClick={() => setOpen(!open)} className="-m-2 p-2 hover:text-ink">
              {open ? 'See less' : 'See all'}
            </button>
          )
        }
      />
      <div className={wide ? threeColumns : gameList}>
        {(long && !open ? games.slice(0, shown) : games).map((g) => (
          <GameRow key={gameKey(g)} game={g} dated={dated} />
        ))}
      </div>
    </section>
  )
}
