import { useParams } from 'react-router'
import type { LeagueId } from './espn'

/** The tabs every sport page has, in order. Scores lives at /:league, the rest at /:league/:section. */
export const SECTIONS = [
  { slug: 'scores', label: 'Scores' },
  { slug: 'schedule', label: 'Schedule' },
  { slug: 'standings', label: 'Standings' },
  { slug: 'stats', label: 'Stats' },
] as const
export type Section = (typeof SECTIONS)[number]['slug']

export const sectionPath = (league: LeagueId, section: Section) => (section === 'scores' ? `/${league}` : `/${league}/${section}`)

/** The sport of a /:league/... page. Routes only render these pages for a known league. */
export function useLeague(): LeagueId {
  const { league } = useParams()
  return league as LeagueId
}
