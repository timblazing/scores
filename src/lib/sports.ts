import { useMatches, useParams } from 'react-router'
import { isLeague, type LeagueId } from './espn'

/** The tabs every sport page has, in order. Scores lives at /:league, the rest at /:league/:section. */
export const SECTIONS = [
  { slug: 'scores', label: 'Scores' },
  { slug: 'schedule', label: 'Schedule' },
  { slug: 'standings', label: 'Standings' },
  { slug: 'stats', label: 'Stats' },
] as const
export type Section = (typeof SECTIONS)[number]['slug']

/** Route handle: `split` pages are a list beside a detail pane on desktop; `section` pages are a tab of the sport page. */
type RouteHandle = { split?: boolean; section?: Section }

export const sectionPath = (league: LeagueId, section: Section) => (section === 'scores' ? `/${league}` : `/${league}/${section}`)

/** The sport and section the current URL is in, if any. Game, team and player pages have a sport but no section. */
export function useSport(): { league?: LeagueId; section?: Section; split?: boolean } {
  const matches = useMatches()
  const last = matches[matches.length - 1]
  const handle = last?.handle as RouteHandle | undefined
  const league = last?.params.league
  return { league: isLeague(league) ? league : undefined, section: handle?.section, split: handle?.split }
}

/** The sport of a /:league/... page. Routes only render these pages for a known league. */
export function useLeague(): LeagueId {
  const { league } = useParams()
  return league as LeagueId
}
