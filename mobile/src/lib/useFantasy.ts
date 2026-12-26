import { useQueries, useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { getScoreboard, type Game } from './espn'
import { usePollWhileShown } from './query'
import { getSlateLines, PROPLINE_KEY } from './propline'
import { getChampionships, getHeadToHead, getHistoryManagers, getRaPlayerPage, getRecords, getRosterGrades, getValues, isSuperflex, RA_KEY } from './rosteraudit'
import { useSettings } from './settings'
import {
  getFantasyLeague,
  getFantasyMatchups,
  getFantasyPlayer,
  getFantasyTeams,
  getNflState,
  getTitleHunt,
  getUserLeagues,
  getWeekProjections,
  projectPoints,
  type FantasyLeague,
  type FantasyMatchup,
  type FantasyPlayer,
} from './sleeper'

export const useNflState = () => useQuery({ queryKey: ['sleeper', 'state'], queryFn: getNflState, staleTime: 5 * 60_000 })
export const useFantasyLeague = (id: string) => useQuery({ queryKey: ['sleeper', 'league', id], queryFn: () => getFantasyLeague(id), staleTime: 60 * 60_000 })
export const useFantasyTeams = (id: string) => useQuery({ queryKey: ['sleeper', 'teams', id], queryFn: () => getFantasyTeams(id), staleTime: 60_000 })

/** The Sleeper user's leagues for the current season, with `visible` leaving out the ones hidden in settings. */
export function useMyFantasyLeagues() {
  const { sleeper, hiddenFantasy } = useSettings()
  const state = useNflState()
  const q = useQuery({
    queryKey: ['sleeper', 'leagues', sleeper?.userId, state.data?.season],
    queryFn: () => getUserLeagues(sleeper!.userId, state.data!.season),
    enabled: !!sleeper && !!state.data,
    staleTime: 10 * 60_000,
  })
  const visible = q.data?.filter((l) => !hiddenFantasy.includes(l.id))
  return { ...q, isPending: !!sleeper && (state.isPending || q.isPending), all: q.data, visible }
}

/** ESPN's NFL games for a regular-season week, keyed by team abbreviation (Sleeper's spelling). */
export function useNflWeekGames(season: string | undefined, week: number) {
  const poll = usePollWhileShown()
  const q = useQuery({
    queryKey: ['sb', 'nfl', String(week), '2', Number(season)],
    queryFn: () => getScoreboard('nfl', { week: String(week), seasonType: '2', year: Number(season) }),
    enabled: (query) => !!season && poll(query),
    refetchInterval: (query) => (query.state.data?.games.some((g) => g.state === 'in') ? 15_000 : 5 * 60_000),
  })
  const byTeam = useMemo(() => {
    const m = new Map<string, Game>()
    for (const g of q.data?.games ?? []) {
      m.set(fromEspn(g.home.abbr), g)
      m.set(fromEspn(g.away.abbr), g)
    }
    return m
  }, [q.data])
  return { byTeam, live: !!q.data?.games.some((g) => g.state === 'in') }
}

const fromEspn = (abbr: string) => (abbr === 'WSH' ? 'WAS' : abbr)

function useFantasyMatchups(id: string, week: number, live: boolean) {
  const enabled = usePollWhileShown()
  return useQuery({ queryKey: ['sleeper', 'matchups', id, week], queryFn: () => getFantasyMatchups(id, week), enabled, refetchInterval: live ? 15_000 : 5 * 60_000 })
}

export function useProjections(season: string | undefined, week: number) {
  return useQuery({ queryKey: ['sleeper', 'proj', season, week], queryFn: () => getWeekProjections(season!, week), enabled: !!season, staleTime: 30 * 60_000, retry: 0 })
}

/** Player info for the given ids: from the week's projections when present, otherwise looked up one by one. */
export function useFantasyPlayers(ids: string[], known: Map<string, FantasyPlayer> | undefined, ready: boolean) {
  const missing = ready ? ids.filter((id) => id !== '0' && !known?.has(id)) : []
  const results = useQueries({ queries: missing.map((id) => ({ queryKey: ['sleeper', 'player', id], queryFn: () => getFantasyPlayer(id), staleTime: 12 * 60 * 60_000 })) })
  const map = new Map(known)
  missing.forEach((id, i) => {
    const p = results[i]?.data
    if (p) map.set(id, p)
  })
  return map
}

/** Share of an NFL game still to play, from ESPN's period and clock. */
function remaining(game: Game | undefined) {
  if (!game || game.state === 'pre') return 1
  if (game.state === 'post' || game.period > 4) return 0
  const [m, s] = game.clock.split(':').map(Number)
  const clock = (m || 0) * 60 + (s || 0)
  return Math.min(1, Math.max(0, ((4 - game.period) * 900 + clock) / 3600))
}

export interface Slot {
  id: string
  points: number
  projection?: number
  /** Points banked plus the projected share of what's left of the game. */
  live?: number
  game?: Game
}

/** Scores each player in a matchup and projects the team total for the week. */
export function scoreMatchup(m: FantasyMatchup, league: FantasyLeague, proj: Map<string, Record<string, number>> | undefined, games: Map<string, Game>, players: Map<string, FantasyPlayer>) {
  const slot = (id: string): Slot => {
    const points = m.playersPoints[id] ?? 0
    const projection = projectPoints(proj?.get(id), league.scoring)
    const game = games.get(players.get(id)?.team ?? '')
    const live = projection == null ? undefined : points + projection * remaining(game)
    return { id, points, projection, live, game }
  }
  const starters = m.starters.map(slot)
  const bench = m.players.filter((id) => !m.starters.includes(id)).map(slot)
  const projected = proj ? starters.reduce((sum, s) => sum + (s.id === '0' ? 0 : (s.live ?? s.points)), 0) : undefined
  // Requires some game info, so the week doesn't read as final while ESPN is still loading.
  const done = starters.some((s) => s.game) && starters.every((s) => s.id === '0' || !s.game || s.game.state === 'post')
  return { total: m.points, starters, bench, projected, done }
}

export type MatchupScore = ReturnType<typeof scoreMatchup>

/** A team's matchup and its opponent's, if it has one that week. */
export type MatchupPair = [FantasyMatchup, FantasyMatchup | undefined]

/** Pairs each team's matchup with its opponent's (same matchup id), mine first. */
function pairMatchups(matchups: FantasyMatchup[], myRoster?: number) {
  const pairs: MatchupPair[] = []
  const seen = new Set<number>()
  const sorted = [...matchups].sort((x, y) => Number(y.rosterId === myRoster) - Number(x.rosterId === myRoster) || (x.matchupId ?? 99) - (y.matchupId ?? 99))
  for (const m of sorted) {
    if (seen.has(m.rosterId)) continue
    const opponent = m.matchupId == null ? undefined : matchups.find((o) => o.matchupId === m.matchupId && o.rosterId !== m.rosterId)
    seen.add(m.rosterId)
    if (opponent) seen.add(opponent.rosterId)
    pairs.push([m, opponent])
  }
  return pairs
}

/** One matchup's players and both sides' scores. The players include any the week's projections leave out, or all of them when those fail to load. */
export function useMatchup(pair: MatchupPair | undefined, league: FantasyLeague | undefined, { proj, games }: FantasyWeek) {
  const players = useFantasyPlayers((pair ?? []).flatMap((m) => m?.players ?? []), proj.data?.players, !proj.isPending)
  const [scoreA, scoreB] = (pair ?? []).map((m) => m && league && scoreMatchup(m, league, proj.data?.stats, games, players))
  return { players, scoreA, scoreB }
}

/** Everything a league's week needs: matchups, teams, projections and the NFL games they depend on. */
export function useFantasyWeek(id: string, week: number) {
  const userId = useSettings().sleeper?.userId
  const state = useNflState()
  const league = useFantasyLeague(id)
  const teams = useFantasyTeams(id)
  const season = league.data?.season ?? state.data?.season
  const nfl = useNflWeekGames(season, week)
  const matchups = useFantasyMatchups(id, week, nfl.live)
  const proj = useProjections(season, week)
  const myRoster = teams.data?.find((t) => t.ownerId === userId)?.rosterId
  return { teams, matchups, proj, games: nfl.byTeam, myRoster, pairs: pairMatchups(matchups.data ?? [], myRoster) }
}

export type FantasyWeek = ReturnType<typeof useFantasyWeek>

/** Who is still playing for the title in this round. Off outside the playoffs. */
export const useTitleHunt = (id: string, round?: number) =>
  useQuery({ queryKey: ['sleeper', 'bracket', id, round], queryFn: () => getTitleHunt(id, round!), enabled: !!round, staleTime: 10 * 60_000, retry: 1 })

/* ---------- RosterAudit and PropLine ---------- */

/** Dynasty values and trends for the league's format, refreshed a few times a day. */
export function usePlayerValues(league: FantasyLeague | undefined) {
  const format = league && isSuperflex(league.rosterPositions) ? 'sf' : '1qb'
  return useQuery({ queryKey: ['ra', 'values', format], queryFn: () => getValues(format), enabled: !!league, staleTime: 6 * 60 * 60_000, retry: 1 })
}

/** Pregame prop lines for the NFL slate. Off when there's no key. */
export function useSlateLines() {
  return useQuery({ queryKey: ['propline', 'slate'], queryFn: getSlateLines, enabled: !!PROPLINE_KEY, staleTime: 30 * 60_000, retry: 1 })
}

export const useLeagueHistory = (league: string) => ({
  managers: useQuery({ queryKey: ['ra', 'managers', league], queryFn: () => getHistoryManagers(league), staleTime: 60 * 60_000, retry: 0 }),
  titles: useQuery({ queryKey: ['ra', 'titles', league], queryFn: () => getChampionships(league), staleTime: 60 * 60_000, retry: 0 }),
  records: useQuery({ queryKey: ['ra', 'records', league], queryFn: () => getRecords(league), staleTime: 60 * 60_000, retry: 0 }),
})

export function useRosterGrades(league: string) {
  const userId = useSettings().sleeper?.userId
  return useQuery({ queryKey: ['ra', 'grades', league], queryFn: () => getRosterGrades(league, userId!), enabled: !!userId, staleTime: 6 * 60 * 60_000, retry: 0 })
}

export function useHeadToHeadHistory(league: string, me?: string | null, them?: string | null) {
  return useQuery({ queryKey: ['ra', 'h2h', league, me, them], queryFn: () => getHeadToHead(league, me!, them!), enabled: !!me && !!them, staleTime: 60 * 60_000, retry: 0 })
}

/** RosterAudit's full player page (usage, outlook, value history). Off when there's no key. */
export function useRaPlayerPage(id: string) {
  return useQuery({ queryKey: ['ra', 'player', id], queryFn: () => getRaPlayerPage(id), enabled: !!RA_KEY, staleTime: 6 * 60 * 60_000, retry: 0 })
}

export const useFantasyPlayer = (id: string) => useQuery({ queryKey: ['sleeper', 'player', id], queryFn: () => getFantasyPlayer(id), staleTime: 12 * 60 * 60_000 })
