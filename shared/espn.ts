// Thin client over ESPN's public (unofficial) JSON endpoints.
// Endpoint reference: https://github.com/pseudo-r/Public-ESPN-API
// Shared by the website (src/lib/espn.ts) and the iOS app (mobile/src/lib/espn.ts). Keep it free of
// platform imports: each client installs its own transport with setEspnFetch. The native app calls
// ESPN directly; the website routes site.api.espn.com through the Worker's edge cache.

type Any = any

export type LeagueId = 'nfl' | 'cfb' | 'nba'

// `slug` is ESPN's league path segment; `logos` is its team-logo folder.
export const LEAGUES: Record<LeagueId, { sport: string; slug: string; logos: string; name: string }> = {
  nfl: { sport: 'football', slug: 'nfl', logos: 'nfl', name: 'NFL' },
  cfb: { sport: 'football', slug: 'college-football', logos: 'ncaa', name: 'CFB' },
  nba: { sport: 'basketball', slug: 'nba', logos: 'nba', name: 'NBA' },
}

export const LEAGUE_IDS: LeagueId[] = ['nfl', 'cfb', 'nba']

export const LEAGUE_TITLES: Record<LeagueId, string> = { nfl: 'NFL', cfb: 'College football', nba: 'NBA' }

export const isLeague = (v: unknown): v is LeagueId => typeof v === 'string' && v in LEAGUES

// College football is limited to FBS (ESPN group 80).
const FBS = '80'

const SITE = 'https://site.api.espn.com/apis/site/v2/sports'
const SITE_V2 = 'https://site.api.espn.com/apis/v2/sports'
const COMMON = 'https://site.web.api.espn.com/apis/common/v3/sports'
const SEARCH = 'https://site.web.api.espn.com/apis/common/v3/search'

type EspnFetch = (url: string, signal?: AbortSignal) => Promise<Response>
let fetchEspn: EspnFetch = (url, signal) => fetch(url, { signal })
/** Replaces how ESPN URLs are fetched (the website's edge-cache proxy). */
export function setEspnFetch(f: EspnFetch) {
  fetchEspn = f
}

async function get<T = Any>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetchEspn(url, signal)
  if (!res.ok) throw new Error(`ESPN returned ${res.status} for ${new URL(url).pathname}`)
  return res.json()
}

const path = (l: LeagueId) => `${LEAGUES[l].sport}/${LEAGUES[l].slug}`
const base = (l: LeagueId) => `${SITE}/${path(l)}`

/* ---------- images ---------- */

export function img(path: string | undefined, w: number, h = w) {
  if (!path) return undefined
  const p = path.replace(/^https?:\/\/a\.espncdn\.com/, '')
  if (p.startsWith('http')) return path
  return `https://a.espncdn.com/combiner/i?img=${p}&w=${w}&h=${h}`
}

// NFL/NBA logos are keyed by abbreviation, college logos by team id.
export function teamLogo(league: LeagueId, abbr: string | undefined, size = 80, id?: string | number) {
  const key = league === 'cfb' ? id : abbr?.toLowerCase()
  if (key == null || key === '') return undefined
  return img(`/i/teamlogos/${LEAGUES[league].logos}/500-dark/${key}.png`, size)
}

export function headshot(league: LeagueId, athleteId: string | undefined, size = 96) {
  if (!athleteId) return undefined
  return img(`/i/headshots/${LEAGUES[league].slug}/players/full/${athleteId}.png`, Math.round(size * 1.375), size)
}

/* ---------- normalized game ---------- */

export type GameState = 'pre' | 'in' | 'post'

export interface Side {
  id: string
  abbr: string
  name: string
  displayName: string
  /** "Ole Miss" for college, "Kansas City" for the NFL. */
  location?: string
  logo?: string
  color: string
  altColor: string
  score?: string
  record?: string
  /** Conference record, college only. */
  confRecord?: string
  rank?: number
  winner?: boolean
  linescores: string[]
}

/** One team's line from one moment (open, close or live). Total is "o55.5" for away, "u55.5" for home. */
export interface OddsLine {
  spread?: string
  spreadOdds?: string
  total?: string
  totalOdds?: string
  ml?: string
}

export interface Odds {
  provider?: string
  open?: { away: OddsLine; home: OddsLine }
  live?: { away: OddsLine; home: OddsLine }
  details?: string
  overUnder?: number
  homeSpread?: string
  awaySpread?: string
  homeSpreadOdds?: string
  awaySpreadOdds?: string
  homeML?: string
  awayML?: string
  overOdds?: string
  underOdds?: string
}

export interface Situation {
  downDistance?: string
  /** Ball spot, "AUB 47". */
  spot?: string
  possessionId?: string
  isRedZone?: boolean
  lastPlay?: string
  /** Timeouts left, football only. The game summary has none, so `getSummary` takes them from the scoreboard. */
  timeouts?: { away: number; home: number }
}

export interface Game {
  id: string
  league: LeagueId
  date: string
  state: GameState
  detail: string
  shortDetail: string
  period: number
  clock: string
  home: Side
  away: Side
  broadcast?: string
  odds?: Odds
  situation?: Situation
  /** ESPN's live win chance for the home team, 0 to 1. Live games only. */
  homeWin?: number
  venue?: string
  note?: string
  timeTBD?: boolean
}

const fmtML = (v: unknown) => {
  if (v == null || v === '') return undefined
  const n = Number(v)
  if (Number.isNaN(n)) return String(v)
  return n > 0 ? `+${n}` : String(n)
}

function oddsAt(o: Any, when: 'open' | 'live'): { away: OddsLine; home: OddsLine } | undefined {
  const ps = o.pointSpread
  const tot = o.total
  const ml = o.moneyline
  const side = (s: 'away' | 'home'): OddsLine => ({
    spread: ps?.[s]?.[when]?.line,
    spreadOdds: ps?.[s]?.[when]?.odds,
    total: tot?.[s === 'away' ? 'over' : 'under']?.[when]?.line,
    totalOdds: tot?.[s === 'away' ? 'over' : 'under']?.[when]?.odds,
    ml: ml?.[s]?.[when]?.odds,
  })
  const r = { away: side('away'), home: side('home') }
  return r.away.spread || r.away.ml || r.away.total ? r : undefined
}

export const isHalftime = (game: Game) => /half\s?time/i.test(game.shortDetail)

/** Nobody has the ball at halftime, though ESPN can still name the last team that did. */
export const hasPossession = (game: Game, side: Side) => game.state === 'in' && !isHalftime(game) && game.situation?.possessionId === side.id

/** Whether this side lost a finished game. Neither side of a tie did. */
export function hasLost(game: Game, side: Side) {
  const other = side.id === game.home.id ? game.away : game.home
  return game.state === 'post' && side.score != null && other.score != null && Number(side.score) < Number(other.score)
}

/** The chance a moneyline implies, bookmaker's margin included. */
function implied(ml: string | undefined) {
  const n = /^even$/i.test(ml ?? '') ? 100 : Number(ml || NaN)
  if (!Number.isFinite(n) || n === 0) return undefined
  return n < 0 ? -n / (100 - n) : 100 / (n + 100)
}

/** The away team's win chance, 0 to 1: ESPN's live number, else the pregame moneyline without the margin. */
export function awayChance(game: Game): number | undefined {
  if (game.homeWin != null) return 1 - game.homeWin
  const away = implied(game.odds?.awayML)
  const home = implied(game.odds?.homeML)
  return away && home ? away / (away + home) : undefined
}

function parseOdds(o: Any): Odds | undefined {
  if (!o) return undefined
  const ps = o.pointSpread
  const tot = o.total
  const ml = o.moneyline
  const odds: Odds = {
    provider: o.provider?.name,
    open: oddsAt(o, 'open'),
    live: oddsAt(o, 'live'),
    details: o.details,
    overUnder: o.overUnder,
    homeSpread: ps?.home?.close?.line,
    awaySpread: ps?.away?.close?.line,
    homeSpreadOdds: ps?.home?.close?.odds,
    awaySpreadOdds: ps?.away?.close?.odds,
    homeML: ml?.home?.close?.odds ?? fmtML(o.homeTeamOdds?.moneyLine),
    awayML: ml?.away?.close?.odds ?? fmtML(o.awayTeamOdds?.moneyLine),
    overOdds: tot?.over?.close?.odds,
    underOdds: tot?.under?.close?.odds,
  }
  if (!odds.details && !odds.overUnder && !odds.homeML) return undefined
  return odds
}

function parseSide(c: Any, league: LeagueId): Side {
  const t = c.team ?? {}
  const rec = Array.isArray(c.records) ? c.records : Array.isArray(c.record) ? c.record : []
  const total = rec.find((r: Any) => r.type === 'total' || r.name === 'overall') ?? rec[0]
  const conf = rec.find((r: Any) => r.type === 'vsconf')
  const rank = Number(c.curatedRank?.current ?? c.rank ?? 0) // AP/CFP rank; 99 = unranked
  return {
    id: String(t.id ?? c.id),
    abbr: t.abbreviation ?? '',
    // Game summaries have no short name, and a college goes by its place, not its mascot.
    name: t.shortDisplayName ?? (league === 'cfb' ? t.location : undefined) ?? t.name ?? t.displayName ?? '',
    displayName: t.displayName ?? '',
    location: t.location,
    logo: teamLogo(league, t.abbreviation, 80, t.id ?? c.id),
    color: t.color ? `#${t.color}` : '#333333',
    altColor: t.alternateColor ? `#${t.alternateColor}` : '#666666',
    score: c.score?.displayValue ?? (typeof c.score === 'string' ? c.score : undefined),
    record: total?.summary ?? total?.displayValue,
    confRecord: conf?.summary ?? conf?.displayValue,
    rank: rank > 0 && rank <= 25 ? rank : undefined,
    winner: c.winner,
    linescores: (c.linescores ?? []).map((l: Any) => String(l.displayValue ?? l.value ?? '')),
  }
}

const broadcastNames = (list: Any[]): string[] => list.flatMap((b: Any) => b.names ?? (b.media?.shortName ? [b.media.shortName] : []))

/** One channel per NBA game: the national broadcast, else League Pass, else the first local feed. */
function primaryBroadcast(comp: Any): string | undefined {
  const list: Any[] = comp.broadcasts ?? []
  const national = broadcastNames(list.filter((b) => b.market === 'national'))[0]
  const all = broadcastNames(list)
  const name = national ?? all.find((n) => /league pass/i.test(n)) ?? comp.broadcast ?? all[0]
  return name?.replace(/^NBA League Pass$/i, 'League Pass')
}

const parseSituation = (s: Any): Situation => ({
  downDistance: s.shortDownDistanceText ?? s.downDistanceText,
  spot: s.possessionText,
  possessionId: s.possession ? String(s.possession) : undefined,
  isRedZone: s.isRedZone,
  lastPlay: s.lastPlay?.text,
  timeouts: typeof s.awayTimeouts === 'number' && typeof s.homeTimeouts === 'number' ? { away: s.awayTimeouts, home: s.homeTimeouts } : undefined,
})

function parseEvent(e: Any, league: LeagueId): Game {
  const comp = e.competitions?.[0] ?? {}
  const status = comp.status ?? e.status ?? {}
  const type = status.type ?? {}
  const cs = comp.competitors ?? []
  const home = cs.find((c: Any) => c.homeAway === 'home') ?? cs[0]
  const away = cs.find((c: Any) => c.homeAway === 'away') ?? cs[1]
  const bc = league === 'nba' ? primaryBroadcast(comp) : comp.broadcast || broadcastNames(comp.broadcasts ?? []).join(', ')
  return {
    id: String(e.id),
    league,
    date: e.date ?? comp.date,
    state: (type.state ?? 'pre') as GameState,
    detail: type.detail ?? type.description ?? '',
    shortDetail: type.shortDetail ?? type.detail ?? '',
    period: status.period ?? 0,
    clock: status.displayClock ?? '',
    home: parseSide(home, league),
    away: parseSide(away, league),
    broadcast: bc || undefined,
    odds: parseOdds(comp.odds?.[0]),
    situation: comp.situation && parseSituation(comp.situation),
    homeWin: type.state === 'in' ? comp.situation?.lastPlay?.probability?.homeWinPercentage : undefined,
    venue: comp.venue?.fullName,
    note: comp.notes?.[0]?.headline ?? comp.series?.summary,
    timeTBD: comp.timeValid === false,
  }
}

/* ---------- scoreboard ---------- */

interface CalendarWeek {
  seasonType: string
  week: string
  label: string
  detail: string
  start: string
  end: string
}

export interface Scoreboard {
  games: Game[]
  week?: number
  seasonType?: number
  year?: number
  weeks?: CalendarWeek[]
}

export async function getScoreboard(
  league: LeagueId,
  q: { date?: string; week?: string; seasonType?: string; year?: number } = {},
): Promise<Scoreboard> {
  const p = new URLSearchParams({ limit: league === 'cfb' ? '300' : '100' })
  if (league === 'cfb') p.set('groups', FBS)
  if (q.date) p.set('dates', q.date)
  if (q.week) {
    p.set('week', q.week)
    if (q.seasonType) p.set('seasontype', q.seasonType)
    if (q.year) p.set('dates', String(q.year))
  }
  const d = await get(`${base(league)}/scoreboard?${p}`)
  const cal = d.leagues?.[0]
  const weeks: CalendarWeek[] | undefined =
    cal?.calendarType === 'list'
      ? cal.calendar.flatMap((t: Any) =>
          (t.entries ?? []).map((w: Any) => ({
            seasonType: String(t.value),
            week: String(w.value),
            label: w.label,
            detail: w.detail,
            start: w.startDate,
            end: w.endDate,
          })),
        )
      : undefined
  return {
    games: (d.events ?? []).map((e: Any) => parseEvent(e, league)),
    week: d.week?.number,
    seasonType: d.season?.type,
    year: d.season?.year,
    weeks,
  }
}

/* ---------- game summary ---------- */

interface Summary {
  game: Game
  raw: Any
}

/** The longest a game page waits for its timeouts. */
const TIMEOUTS_WAIT_MS = 1000

/** One game's timeouts from the scoreboard feed, or nothing if it fails or is slow: the page goes on without them. */
async function getTimeouts(league: LeagueId, id: string): Promise<Situation['timeouts']> {
  const abort = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => {
      resolve(undefined)
      abort.abort()
    }, TIMEOUTS_WAIT_MS)
  })
  const sent = get(`${base(league)}/scoreboard/${id}`, abort.signal).then(
    (d) => parseSituation(d.competitions?.[0]?.situation ?? {}).timeouts,
    () => undefined,
  )
  return Promise.race([sent, late]).finally(() => clearTimeout(timer))
}

export async function getSummary(league: LeagueId, id: string): Promise<Summary> {
  const d = await get(`${base(league)}/summary?event=${id}`)
  const h = d.header ?? {}
  const game = parseEvent({ ...h, id: h.id ?? id, competitions: h.competitions }, league)
  // Header lacks odds; pull from pickcenter.
  game.odds = parseOdds(d.pickcenter?.[0]) ?? game.odds
  if (!game.venue) game.venue = d.gameInfo?.venue?.fullName
  // A bowl's name, or the playoff round.
  if (!game.note) game.note = h.gameNote
  if (d.situation && game.state === 'in') game.situation = parseSituation(d.situation)
  // Football summaries have no top-level situation; the header competitors carry `possession`.
  const withBall = h.competitions?.[0]?.competitors?.find((c: Any) => c.possession)
  if (withBall && game.state === 'in') game.situation = { ...game.situation, possessionId: String(withBall.id) }
  if (game.state === 'in' && league !== 'nba') {
    const timeouts = await getTimeouts(league, id)
    if (timeouts) game.situation = { ...game.situation, timeouts }
  }
  if (game.state === 'in') game.homeWin = d.winprobability?.at(-1)?.homeWinPercentage ?? game.homeWin
  return { game, raw: d }
}

/* ---------- standings ---------- */

export interface StandingRow {
  team: { id: string; abbr: string; name: string; displayName: string; logo?: string }
  stats: Record<string, string>
  note?: string
}

export interface StandingGroup {
  name: string
  short: string
  groups: { name: string; rows: StandingRow[] }[]
}

function parseEntries(entries: Any[], league: LeagueId): StandingRow[] {
  return entries.map((e: Any) => {
    const stats: Record<string, string> = {}
    for (const s of e.stats ?? []) {
      const k = s.name ?? s.type
      // College entries repeat each stat per split (home, away, ...); the first is overall.
      if (k && !(k in stats)) stats[k] = s.displayValue ?? s.summary ?? String(s.value ?? '')
    }
    return {
      team: {
        id: String(e.team.id),
        abbr: e.team.abbreviation,
        name: e.team.shortDisplayName ?? e.team.name,
        displayName: e.team.displayName,
        logo: teamLogo(league, e.team.abbreviation, 48, e.team.id),
      },
      stats,
      note: e.note?.description,
    }
  })
}

/** By playoff seed, then winning percentage. */
export const sortRows = (rows: StandingRow[]) =>
  rows.sort(
    (a, b) =>
      Number(a.stats.playoffSeed ?? 99) - Number(b.stats.playoffSeed ?? 99) ||
      Number(b.stats.winPercent ?? 0) - Number(a.stats.winPercent ?? 0),
  )

export async function getStandings(league: LeagueId): Promise<StandingGroup[]> {
  const q = league === 'nfl' ? '?level=3' : league === 'cfb' ? `?group=${FBS}` : ''
  const d = await get(`${SITE_V2}/${path(league)}/standings${q}`)
  return (d.children ?? []).map((conf: Any) => ({
    name: conf.name,
    short: (league === 'cfb' ? conf.shortName : conf.abbreviation) ?? conf.name,
    groups: conf.children?.length
      ? conf.children.map((div: Any) => ({ name: div.name, rows: sortRows(parseEntries(div.standings?.entries ?? [], league)) }))
      : [{ name: conf.name, rows: sortRows(parseEntries(conf.standings?.entries ?? [], league)) }],
  }))
}

/* ---------- teams ---------- */

export interface TeamLite {
  id: string
  league: LeagueId
  abbr: string
  name: string
  displayName: string
  logo?: string
}

// Note: `/teams` and `/teams/{id}` don't send CORS headers, so team data comes
// from standings (list) and the schedule endpoint (detail), which do.
export async function getTeams(league: LeagueId): Promise<TeamLite[]> {
  const confs = await getStandings(league)
  return confs
    .flatMap((c) => c.groups.flatMap((g) => g.rows))
    .map((r) => ({
      id: r.team.id,
      league,
      abbr: r.team.abbr,
      name: r.team.name,
      displayName: r.team.displayName,
      logo: teamLogo(league, r.team.abbr, 64, r.team.id),
    }))
    .sort((a, b) => a.displayName.localeCompare(b.displayName))
}

interface TeamSchedule {
  team: { id: string; abbr: string; location: string; name: string; displayName: string; color: string; record?: string; standing?: string }
  games: Game[]
}

export async function getTeamSchedule(league: LeagueId, id: string, seasonType?: string): Promise<TeamSchedule> {
  const d = await get(`${base(league)}/teams/${id}/schedule${seasonType ? `?seasontype=${seasonType}` : ''}`)
  const t = d.team ?? {}
  return {
    team: {
      id: String(t.id ?? id),
      abbr: t.abbreviation,
      location: t.location,
      name: t.name,
      displayName: t.displayName,
      color: t.color ? `#${t.color}` : '#333333',
      record: t.recordSummary,
      standing: t.standingSummary,
    },
    games: (d.events ?? []).map((e: Any) => parseEvent(e, league)),
  }
}

export const getRoster = (league: LeagueId, id: string) => get(`${base(league)}/teams/${id}/roster`)

/* ---------- news ---------- */

export interface Article {
  id: string
  headline: string
  description?: string
  published: string
  image?: string
  url?: string
  teams: string[]
}

export async function getNews(league: LeagueId, teamId?: string, limit = 25): Promise<Article[]> {
  const p = new URLSearchParams({ limit: String(limit) })
  if (teamId) p.set('team', teamId)
  const d = await get(`${base(league)}/news?${p}`)
  return (d.articles ?? [])
    .filter((a: Any) => a.headline)
    .map((a: Any) => ({
      id: String(a.dataSourceIdentifier ?? a.id ?? a.headline),
      headline: a.headline,
      description: a.description,
      published: a.published,
      image: a.images?.[0]?.url,
      url: a.links?.web?.href,
      teams: (a.categories ?? []).filter((c: Any) => c.type === 'team').map((c: Any) => c.description),
    }))
}

/* ---------- athletes ---------- */

export const getAthlete = (league: LeagueId, id: string) =>
  get(`${COMMON}/${path(league)}/athletes/${id}`).then((d) => d.athlete)

export const getAthleteOverview = (league: LeagueId, id: string) =>
  get(`${COMMON}/${path(league)}/athletes/${id}/overview`).then((d) => {
    // ESPN includes seasons with no recorded stats (e.g. Rocky Beers, 2022).
    if (d.statistics?.splits) {
      d.statistics.splits = d.statistics.splits.filter((s: Any) => Array.isArray(s.stats) && s.stats.length > 0)
    }
    return d
  })

export const getAthleteGamelog = (league: LeagueId, id: string) =>
  get(`${COMMON}/${path(league)}/athletes/${id}/gamelog`)

/* ---------- search ---------- */

export interface PlayerHit {
  id: string
  league: LeagueId
  name: string
  team?: string
  teamAbbr?: string
  position?: string
  jersey?: string
  headshot?: string
  relevance: number
}

// common/v3/search filters by one league per request, so each league is fetched in parallel.
export async function searchPlayers(query: string, signal?: AbortSignal, limit = 6): Promise<PlayerHit[]> {
  const lists = await Promise.all(
    LEAGUE_IDS.map(async (league) => {
      const { sport, slug } = LEAGUES[league]
      const p = new URLSearchParams({ query, type: 'player', sport, league: slug, limit: String(limit) })
      const d = await get(`${SEARCH}?${p}`, signal)
      return (d.items ?? [])
        .filter((a: Any) => a.league === slug && a.isActive !== false)
        .map((a: Any): PlayerHit => {
          const team = (a.teamRelationships ?? []).find((r: Any) => r.type === 'team')?.core
          return {
            id: String(a.id),
            league,
            name: a.displayName,
            team: team?.displayName,
            teamAbbr: team?.abbreviation,
            position: a.position?.abbreviation,
            jersey: a.jersey,
            headshot: headshot(league, String(a.id), 64),
            relevance: Number(a.relevance ?? 0),
          }
        })
    }),
  )
  return lists.flat().sort((a, b) => b.relevance - a.relevance)
}

/* ---------- league leaders ---------- */

interface Leader {
  athlete: { id: string; name: string; shortName: string; position?: string; headshot?: string }
  team?: { id: string; abbr: string; logo?: string }
  value: string
}
export interface LeaderCategory {
  name: string
  label: string
  abbr: string
  leaders: Leader[]
}

/** The season's statistical leaders, top five per category, in ESPN's category order. */
export async function getLeaders(league: LeagueId): Promise<LeaderCategory[]> {
  const d = await get(`${SITE.replace('/v2/', '/v3/')}/${path(league)}/leaders?limit=5`)
  return (d.leaders?.categories ?? []).map((c: Any) => ({
    name: c.name,
    label: c.displayName,
    abbr: c.abbreviation,
    leaders: (c.leaders ?? []).slice(0, 5).map((l: Any): Leader => ({
      athlete: {
        id: String(l.athlete?.id),
        name: l.athlete?.displayName,
        shortName: l.athlete?.shortName ?? l.athlete?.displayName,
        position: l.athlete?.position?.abbreviation,
        headshot: headshot(league, String(l.athlete?.id), 96),
      },
      team: l.team && { id: String(l.team.id), abbr: l.team.abbreviation, logo: teamLogo(league, l.team.abbreviation, 48, l.team.id) },
      value: l.displayValue,
    })),
  }))
}
