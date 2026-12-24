// Thin client over Sleeper's public API for the Fantasy tab.
// Docs: https://docs.sleeper.com — projections come from the undocumented api.sleeper.com feed,
// the same one the sleeper-fantasy-dashboard repo uses.

import type { SleeperUser } from './settings'

type Any = any

const API = 'https://api.sleeper.app/v1'
const API2 = 'https://api.sleeper.com'

/** League name short enough to sit on one line over the sky. */
export function shortLeagueName(name: string, max = 28) {
  const words = name.split(/\s+/)
  let out = words[0]
  for (const w of words.slice(1)) {
    if ((out + ' ' + w).length > max) break
    out += ' ' + w
  }
  return out
}

async function get<T = Any>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Sleeper returned ${res.status} for ${new URL(url).pathname}`)
  return res.json()
}

/* ---------- types ---------- */

export interface NflState {
  week: number
  season: string
  seasonType: string
}

export interface FantasyLeague {
  id: string
  name: string
  season: string
  rosterPositions: string[]
  scoring: Record<string, number>
  playoffWeekStart: number
  playoffTeams: number
  /** Sleeper's playoff_round_type: 0 is a week per round, 1 a two-week final, 2 two weeks per round. */
  playoffRounds: number
  divisions: Record<number, string>
}

export interface FantasyTeam {
  rosterId: number
  ownerId: string | null
  name: string
  avatar?: string
  wins: number
  losses: number
  ties: number
  pointsFor: number
  pointsAgainst: number
  division?: number
  streak?: string
}

export interface FantasyMatchup {
  rosterId: number
  matchupId: number | null
  points: number
  starters: string[]
  players: string[]
  playersPoints: Record<string, number>
}

export interface FantasyPlayer {
  id: string
  name: string
  position: string
  team: string | null
  injury?: string | null
}

/* ---------- images ---------- */

export const avatarUrl = (id?: string | null) => (!id ? undefined : id.startsWith('http') ? id : `https://sleepercdn.com/avatars/thumbs/${id}`)

export const isDefense = (id: string) => /^[A-Z]{2,4}$/.test(id)

/* ---------- requests ---------- */

/** Sleeper answers 200 with a null body for unknown usernames. */
export async function getSleeperUser(username: string): Promise<SleeperUser | null> {
  const u = await get(`${API}/user/${encodeURIComponent(username)}`)
  return u?.user_id ? { userId: u.user_id, username: u.username ?? username, displayName: u.display_name } : null
}

export async function getUserLeagues(userId: string, season: string): Promise<{ id: string; name: string }[]> {
  const ls = await get<Any[]>(`${API}/user/${userId}/leagues/nfl/${season}`)
  return (ls ?? []).map((l) => ({ id: l.league_id, name: l.name }))
}

export async function getNflState(): Promise<NflState> {
  const s = await get(`${API}/state/nfl`)
  return { week: Number(s.week) || 1, season: String(s.season), seasonType: String(s.season_type) }
}

export async function getFantasyLeague(id: string): Promise<FantasyLeague> {
  const l = await get(`${API}/league/${id}`)
  const divisions: Record<number, string> = {}
  for (let i = 1; i <= (l.settings?.divisions ?? 0); i++) divisions[i] = l.metadata?.[`division_${i}`] ?? `Division ${i}`
  return {
    id: l.league_id,
    name: l.name,
    season: l.season,
    rosterPositions: l.roster_positions ?? [],
    scoring: l.scoring_settings ?? {},
    playoffWeekStart: l.settings?.playoff_week_start || 15,
    playoffTeams: l.settings?.playoff_teams ?? 0,
    playoffRounds: l.settings?.playoff_round_type ?? 0,
    divisions,
  }
}

/** How far into the playoffs a week is, from round 1, and what that round is called. */
export function playoffRound(league: FantasyLeague, week: number) {
  const into = week - league.playoffWeekStart
  const rounds = Math.ceil(Math.log2(league.playoffTeams || 4))
  const round = 1 + (league.playoffRounds === 2 ? Math.floor(into / 2) : league.playoffRounds === 1 ? Math.min(into, rounds - 1) : into)
  if (into < 0 || round > rounds) return undefined
  return { round, name: ['Final', 'Semifinals', 'Quarterfinals'][rounds - round] ?? 'Playoffs' }
}

/** Teams still playing for the title in a round of the playoffs, by roster id. Later rounds count, for teams with a bye. */
export async function getTitleHunt(id: string, round: number): Promise<number[]> {
  const games = await get<Any[]>(`${API}/league/${id}/winners_bracket`)
  // `p` is the place a game decides, so anything past first is a consolation game.
  return games.filter((g) => g.r >= round && (!g.p || g.p === 1)).flatMap((g) => [g.t1, g.t2].filter((t) => typeof t === 'number'))
}

const pts = (whole?: number, decimal?: number) => (whole ?? 0) + (decimal ?? 0) / 100

/** League rosters joined with their managers. */
export async function getFantasyTeams(id: string): Promise<FantasyTeam[]> {
  const [rosters, users] = await Promise.all([get<Any[]>(`${API}/league/${id}/rosters`), get<Any[]>(`${API}/league/${id}/users`)])
  const byId = new Map(users.map((u) => [u.user_id, u]))
  return rosters.map((r) => {
    const u = byId.get(r.owner_id)
    const s = r.settings ?? {}
    return {
      rosterId: r.roster_id,
      ownerId: r.owner_id ?? null,
      name: u?.metadata?.team_name || u?.display_name || `Team ${r.roster_id}`,
      avatar: avatarUrl(u?.metadata?.avatar || u?.avatar),
      wins: s.wins ?? 0,
      losses: s.losses ?? 0,
      ties: s.ties ?? 0,
      pointsFor: pts(s.fpts, s.fpts_decimal),
      pointsAgainst: pts(s.fpts_against, s.fpts_against_decimal),
      division: s.division || undefined,
      streak: r.metadata?.streak,
    }
  })
}

export async function getFantasyMatchups(id: string, week: number): Promise<FantasyMatchup[]> {
  const ms = await get<Any[]>(`${API}/league/${id}/matchups/${week}`)
  return ms.map((m) => ({
    rosterId: m.roster_id,
    matchupId: m.matchup_id ?? null,
    points: m.custom_points ?? m.points ?? 0,
    starters: m.starters ?? [],
    players: m.players ?? [],
    playersPoints: m.players_points ?? {},
  }))
}

export interface WeekProjections {
  stats: Map<string, Record<string, number>>
  players: Map<string, FantasyPlayer>
}

const toPlayer = (id: string, p: Any): FantasyPlayer => ({
  id,
  name: isDefense(id) ? `${p?.last_name ?? id} D/ST` : [p?.first_name, p?.last_name].filter(Boolean).join(' ') || id,
  position: p?.position ?? p?.fantasy_positions?.[0] ?? '',
  team: p?.team ?? (isDefense(id) ? id : null),
  injury: p?.injury_status,
})

/** One week of Sleeper projections (~2MB). Each row carries basic player info, which saves a lookup per player. */
export async function getWeekProjections(season: string, week: number): Promise<WeekProjections> {
  const p = new URLSearchParams({ season_type: 'regular' })
  for (const pos of ['QB', 'RB', 'WR', 'TE', 'K', 'DEF']) p.append('position[]', pos)
  const rows = await get<Any[]>(`${API2}/projections/nfl/${season}/${week}?${p}`)
  const stats = new Map<string, Record<string, number>>()
  const players = new Map<string, FantasyPlayer>()
  for (const r of rows) {
    if (r.stats) stats.set(r.player_id, r.stats)
    if (r.player) players.set(r.player_id, toPlayer(r.player_id, r.player))
  }
  return { stats, players }
}

/** Single player lookup, for anyone missing from the week's projections (bye weeks, injured reserve). */
export const getFantasyPlayer = async (id: string) => toPlayer(id, await get(`${API2}/players/nfl/${id}`))

/* ---------- scoring ---------- */

export function projectPoints(stats: Record<string, number> | undefined, scoring: Record<string, number>) {
  if (!stats) return undefined
  const total = Object.entries(scoring).reduce((sum, [k, mult]) => sum + (stats[k] ?? 0) * mult, 0)
  return Number.isFinite(total) ? Math.max(0, total) : undefined
}

const SLOT_LABELS: Record<string, string> = { SUPER_FLEX: 'SF', REC_FLEX: 'W/T', WRRB_FLEX: 'W/R', IDP_FLEX: 'IDP', FLEX: 'FLX' }
export const slotLabel = (slot: string) => SLOT_LABELS[slot] ?? slot

/** Lineup slots that count toward the score (everything but bench, taxi and IR). */
export const starterSlots = (league: FantasyLeague) => league.rosterPositions.filter((p) => !['BN', 'TAXI', 'IR'].includes(p))

export const teamOf = (teams: FantasyTeam[] | undefined, m: FantasyMatchup | undefined) => (m ? teams?.find((t) => t.rosterId === m.rosterId) : undefined)
export const record = (t: FantasyTeam) => `${t.wins}-${t.losses}${t.ties ? `-${t.ties}` : ''}`
