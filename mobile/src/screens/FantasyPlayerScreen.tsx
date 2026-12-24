// A fantasy player, opened from a lineup: this week's sportsbook lines, dynasty value, outlook and usage.
// Every section hides itself when its source has nothing (no key, no lines posted, player not ranked).
import { useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { kickoff } from '@/components/fantasy/LineupRow'
import { RosterAuditCredit } from '@/components/fantasy/RosterAuditCredit'
import { Page, PagePlaceholder } from '@/components/Page'
import { BarTitle, PageTop } from '@/components/PageTop'
import { QUIET_SKY } from '@/components/Sky'
import { StatTable, type TableRow } from '@/components/StatTable'
import { Fact, injuryTone, Logo, Muted, Section, Sections, Stats, Text, usePullRefresh } from '@/components/ui'
import type { Game } from '@/lib/espn'
import { sideIn } from '@/lib/fantasyMatchup'
import { american, BOOKS, linesFor, STATS, type PlayerLines } from '@/lib/propline'
import { isSuperflex, type PlayerValue, type RaPlayerPage } from '@/lib/rosteraudit'
import { isDefense, projectPoints, type FantasyPlayer } from '@/lib/sleeper'
import { teamsSky } from '@/lib/teamSky'
import { useFantasyLeague, useFantasyPlayer, useNflState, useNflWeekGames, usePlayerValues, useProjections, useRaPlayerPage, useSlateLines } from '@/lib/useFantasy'
import { colors, SECTION_GAP, sizes } from '@/theme'
import { PlayerPhoto } from './PlayerScreen'

type Any = any

const signed = (n: number) => (n > 0 ? `+${n.toLocaleString()}` : n < 0 ? `−${Math.abs(n).toLocaleString()}` : '0')

/** Sleeper's short names for a position, said in full. */
const POSITIONS: Record<string, string> = { QB: 'quarterback', RB: 'running back', WR: 'receiver', TE: 'tight end', K: 'kicker', DEF: 'defense' }

export default function FantasyPlayerScreen() {
  const { id, league: leagueId } = useLocalSearchParams<{ id: string; league?: string }>()
  const player = useFantasyPlayer(id)
  const league = useFantasyLeague(leagueId ?? '')
  const state = useNflState()
  const week = Number(state.data?.week) || 1
  const games = useNflWeekGames(state.data?.season, week)
  const proj = useProjections(state.data?.season, week)
  const slate = useSlateLines()
  const values = usePlayerValues(league.data)
  const page = useRaPlayerPage(id)
  const refresh = usePullRefresh(() => Promise.all([player.refetch(), slate.refetch(), page.refetch()]))

  if (!player.data) return <PagePlaceholder query={player} refreshControl={refresh} />

  const p = player.data
  const sf = league.data ? isSuperflex(league.data.rosterPositions) : true
  const game = p.team ? games.byTeam.get(p.team) : undefined
  const side = game && sideIn(game, p.team)
  const lines = game?.state === 'pre' ? linesFor(slate.data, p.name, [game.home.id, game.away.id]) : undefined
  const projected = league.data && projectPoints(proj.data?.stats.get(id), league.data.scoring)
  const value = values.data?.get(id)
  const defense = p.position === 'DEF' || isDefense(id)
  const photo = page.data?.photo ?? `https://sleepercdn.com/content/nfl/players/thumb/${id}.jpg`

  return (
    <Page sky={side ? teamsSky([side.color]) : QUIET_SKY} bar title={<BarTitle>{p.name}</BarTitle>} refreshControl={refresh}>
      <PageTop
        picture={defense ? <Logo src={`https://sleepercdn.com/images/team_logos/nfl/${id.toLowerCase()}.png`} size={92} /> : <PlayerPhoto src={photo} />}
        name={p.name}
        meta={[side?.name ?? p.team ?? 'Free agent', POSITIONS[p.position] ?? p.position].filter(Boolean).join(', ')}
        stats={topStats(projected, page.data, league.data?.scoring)}
      >
        {p.injury ? (
          <Text strong size={sizes.tab} color={injuryTone(p.injury)} style={{ marginTop: 4 }}>
            {p.injury}
          </Text>
        ) : null}
      </PageTop>
      <View style={{ height: SECTION_GAP }} />
      <Sections>
        {game ? <ThisWeek game={game} player={p} lines={lines} /> : null}
        {page.data ? <Value page={page.data} sf={sf} position={p.position} /> : value ? <BasicValue v={value} /> : null}
        {page.data ? <Outlook page={page.data} sf={sf} /> : null}
        {page.data ? <Usage page={page.data} /> : null}
      </Sections>
    </Page>
  )
}

/** Points a game in the league's own scoring: full, half or no points for a catch. */
function perGame(page: RaPlayerPage | undefined, scoring?: Record<string, number>) {
  const catches = scoring?.rec ?? 1
  return catches >= 1 ? page?.ppgPpr : catches > 0 ? page?.ppgHalf : page?.ppgStd
}

function topStats(projected: number | undefined, page: RaPlayerPage | undefined, scoring?: Record<string, number>) {
  const ppg = perGame(page, scoring)
  const o = page?.outcome
  return [
    { label: 'Projected', value: projected?.toFixed(1) },
    { label: 'Points a game', value: ppg?.toFixed(1) },
    { label: 'Floor', value: o?.p10 },
    { label: 'Ceiling', value: o?.p90 },
  ].filter((s): s is { label: string; value: string } => !!s.value)
}

const LINE_NAMES = { pass: 'Passing yards', rush: 'Rushing yards', rec: 'Receiving yards' }

/** The game, and each book's lines on the player. Books and rows without a line are left out. */
function ThisWeek({ game, player, lines }: { game: Game; player: FantasyPlayer; lines?: PlayerLines }) {
  const us = sideIn(game, player.team)
  const them = us === game.home ? game.away : game.home
  const where = `${us === game.home ? 'vs' : 'at'} ${them.name}`
  const note = game.state === 'pre' ? `${kickoff(game.date)} ${where}` : `${us.score}–${them.score} ${where}, ${game.state === 'post' ? 'final' : game.shortDetail.replace(/^(.+) - (.+)$/, '$2 $1')}`
  const rows = !lines
    ? []
    : [
        ...STATS.filter((s) => lines.yards[s.key]).map((s) => ({ label: LINE_NAMES[s.key], by: lines.yards[s.key]!, fmt: (n: number) => String(n) })),
        ...(Object.keys(lines.td).length ? [{ label: 'Anytime touchdown', by: lines.td, fmt: american }] : []),
      ]
  const books = BOOKS.filter((b) => rows.some((r) => r.by[b.key] != null))
  const table: TableRow[] = rows.map((r) => ({ key: r.label, left: r.label, cells: books.map((b) => (r.by[b.key] != null ? r.fmt(r.by[b.key]!) : undefined)) }))
  return (
    <Section title="This week" note={books.length ? note : undefined}>
      {books.length ? (
        <>
          <StatTable headers={books.map((b) => b.short)} rows={table} minLeft={150} />
          <Muted size={sizes.caption} style={{ marginTop: 8 }}>
            {books.map((b) => `${b.short} ${b.name}`).join(', ')}
          </Muted>
        </>
      ) : (
        <Fact label="Game">{note}</Fact>
      )}
    </Section>
  )
}

const badges = (v: { buyLow: boolean; sellHigh: boolean; breakout: boolean }) => [v.buyLow && 'buy low', v.sellHigh && 'sell high', v.breakout && 'breakout']
const join = (parts: unknown[]) => parts.filter(Boolean).join(', ')

/** Keyless fallback: the value row from RosterAudit's rankings. */
function BasicValue({ v }: { v: PlayerValue }) {
  return (
    <Section title="Dynasty value" note={join([`#${v.rankOverall}`, ...badges(v)])}>
      <View style={{ height: 14 }} />
      <Stats
        items={[
          { value: v.value.toLocaleString(), label: 'Value' },
          { value: signed(v.trend7d), label: '7 days' },
          { value: signed(v.trend30d), label: '30 days' },
        ]}
      />
      <RosterAuditCredit />
    </Section>
  )
}

function Value({ page, sf, position }: { page: RaPlayerPage; sf: boolean; position: string }) {
  const v = page.value
  const value = sf ? v.sf : v.oneQb
  const rank = sf ? v.rankSf : v.rank1qb
  const posRank = sf ? v.rankPosSf : v.rankPos1qb
  const history = page.history.map((h) => (sf ? h.sf : h.oneQb)).filter((n) => n > 0)
  if (!value) return null
  return (
    <Section title="Dynasty value" note={join([posRank && `${position}${posRank}`, rank && `#${rank} overall`, ...badges(v)])}>
      {history.length > 2 ? <Sparkline points={history} /> : <View style={{ height: 14 }} />}
      <Stats
        items={[
          { value: value.toLocaleString(), label: sf ? 'Superflex' : 'One QB' },
          { value: signed(v.trend7d), label: '7 days' },
          { value: signed(v.trend30d), label: '30 days' },
          { value: signed(v.trend90d), label: '90 days' },
        ]}
      />
      <RosterAuditCredit prefix={join([v.tierLabel, history.length > 2 && `${history.length} weeks`]) + '. '} />
    </Section>
  )
}

function Sparkline({ points, height = 90 }: { points: number[]; height?: number }) {
  const width = 361
  const lo = Math.min(...points)
  const span = Math.max(...points) - lo || 1
  const d = points.map((n, i) => `${i ? 'L' : 'M'}${((i / (points.length - 1)) * (width - 4) + 2).toFixed(1)} ${(height - 3 - ((n - lo) / span) * (height - 6)).toFixed(1)}`).join('')
  return (
    <View style={{ marginTop: 14, marginBottom: 12 }}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <Path d={d} stroke={colors.ink} strokeWidth={2} fill="none" vectorEffect="non-scaling-stroke" />
      </Svg>
    </View>
  )
}

function Outlook({ page, sf }: { page: RaPlayerPage; sf: boolean }) {
  const o = page.outcome
  const summary = (sf ? page.outlook : page.outlook1qb) ?? page.outlook
  const years = page.years.filter((y) => (sf ? y.sf : y.oneQb))
  const odds = [
    { label: 'Median', value: o?.p50 },
    { label: 'Breakout', value: o?.breakoutPct != null && `${Math.round(o.breakoutPct)}%` },
    { label: 'Bust', value: o?.bustPct != null && `${Math.round(o.bustPct)}%` },
    { label: 'Age', value: page.age?.toFixed(1) },
  ].filter((s): s is { label: string; value: string } => !!s.value)
  if (!odds.length && !summary && !years.length) return null
  return (
    <Section title="Outlook">
      <View style={{ gap: 14, paddingTop: 14 }}>
        <Stats items={odds} />
        {summary ? <Muted style={{ lineHeight: 22 }}>{summary}</Muted> : null}
        {page.cliff?.summary ? (
          <Text color={colors.warn} style={{ lineHeight: 22 }}>
            Age cliff, {page.cliff.level}. {page.cliff.summary}
          </Text>
        ) : null}
        {years.length ? <StatTable headLeft="Year" headers={['Value', 'Confidence']} rows={years.map((y) => ({ key: String(y.year), left: String(y.year), cells: [(sf ? y.sf : y.oneQb!).toLocaleString(), y.confidence] }))} /> : null}
      </View>
    </Section>
  )
}

function Usage({ page }: { page: RaPlayerPage }) {
  const weeks = page.weekly.filter((w) => w.snapPct != null || w.targets != null || w.carries != null).slice(0, 8)
  if (!weeks.length) return null
  const cols = (
    [
      ['snapPct', 'Snaps'],
      ['targets', 'Targets'],
      ['carries', 'Carries'],
      ['rzTouches', 'Red zone'],
    ] as const
  ).filter(([k]) => weeks.some((w: Any) => w[k]))
  return (
    <Section title="Usage">
      <StatTable
        headLeft="Week"
        headers={cols.map(([, h]) => h)}
        rows={weeks.map((w) => ({ key: String(w.week), left: `Wk ${w.week} ${w.opp ?? ''}`.trim(), cells: cols.map(([k]) => (w[k] == null ? undefined : k === 'snapPct' ? `${w[k]}%` : String(w[k]))) }))}
        minLeft={96}
      />
      <RosterAuditCredit prefix="Red zone counts targets and carries. " />
    </Section>
  )
}
