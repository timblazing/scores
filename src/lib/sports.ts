import { useMatches, useParams } from 'react-router'
import { isLeague, type LeagueId } from './espn'

/** The pages every sport has, in nav order. Each lives at /:league/:section. */
export const SECTIONS = [
  { slug: 'scores', label: 'Scores' },
  { slug: 'schedule', label: 'Schedule' },
  { slug: 'standings', label: 'Standings' },
  { slug: 'stats', label: 'Stats' },
  { slug: 'teams', label: 'Teams' },
] as const
export type Section = (typeof SECTIONS)[number]['slug']

/** Nav labels: short on the bar, full in menus and headings. */
export const SPORT_NAMES: Record<LeagueId, { short: string; long: string }> = {
  nfl: { short: 'NFL', long: 'NFL' },
  cfb: { short: 'CFB', long: 'College Football' },
  nba: { short: 'NBA', long: 'NBA' },
}

/** Route handle: `split` pages are a list beside a detail pane on desktop; `section` pages get the sport sub-nav. */
export type RouteHandle = { split?: boolean; section?: Section }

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
