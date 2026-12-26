import type { ReactNode } from 'react'
import { gameSky } from '../../shared/sky'
import { LEAGUE_TITLES, type LeagueId } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { SECTIONS, sectionPath, type Section } from '@/lib/sports'
import { useTopGame } from '@/lib/topGame'
import { Duel } from './Duel'
import { PageTop } from './PageTop'
import { LinkTabs, PageTitle, TabBar } from './ui'

/** One of a sport's four tabs. While a followed team plays, all of them wear that game's sky and Scores shows it. */
export function SportPage({ league, section, control, children }: { league: LeagueId; section: Section; control?: ReactNode; children: ReactNode }) {
  const { favs } = useFavorites()
  const game = useTopGame(league)
  const title = <PageTitle>{LEAGUE_TITLES[league]}</PageTitle>
  return (
    <>
      <PageTop sky={game && gameSky(game, favs)}>
        {section === 'scores' && game ? (
          <>
            <h1 className="sr-only">{LEAGUE_TITLES[league]} scores</h1>
            <Duel game={game} />
          </>
        ) : (
          title
        )}
      </PageTop>
      <TabBar>
        <LinkTabs label={`${LEAGUE_TITLES[league]} sections`} current={sectionPath(league, section)} options={SECTIONS.map((s) => ({ to: sectionPath(league, s.slug), label: s.label }))} />
        {control}
      </TabBar>
      {children}
    </>
  )
}
