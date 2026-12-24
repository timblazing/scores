import type { ReactNode } from 'react'
import { gameSky } from '../../shared/sky'
import { LEAGUE_TITLES, type LeagueId } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { SECTIONS, sectionPath, type Section } from '@/lib/sports'
import { QUIET_SKY } from '@/lib/skies'
import { useTopGame } from '@/lib/topGame'
import { Duel, DuelLoading } from './Duel'
import { PageTop } from './PageTop'
import { LinkTabs, PageTitle, TabBar } from './ui'

/** One of a sport's four tabs. All of them wear its top game's sky; Scores shows the game too. */
export function SportPage({ league, section, control, children }: { league: LeagueId; section: Section; control?: ReactNode; children: ReactNode }) {
  const { favs } = useFavorites()
  const { game, isPending } = useTopGame(league)
  const title = <PageTitle>{LEAGUE_TITLES[league]}</PageTitle>
  return (
    <>
      <PageTop sky={game ? gameSky(game, favs) : QUIET_SKY}>
        {section !== 'scores' ? (
          title
        ) : game ? (
          <>
            <h1 className="sr-only">{LEAGUE_TITLES[league]} scores</h1>
            <Duel game={game} />
          </>
        ) : isPending ? (
          <DuelLoading />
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
