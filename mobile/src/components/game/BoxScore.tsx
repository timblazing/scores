import { useState } from 'react'
import { View } from 'react-native'
import type { Game } from '@/lib/espn'
import { statHead } from '@/lib/players'
import { StatTable, type TableRow } from '../StatTable'
import { Empty, Muted, Section, Sections, Tabs } from '../ui'
import { forSide } from './teams'

type Any = any

const GROUP_TITLES: Record<string, string> = {
  passing: 'Passing',
  rushing: 'Rushing',
  receiving: 'Receiving',
  fumbles: 'Fumbles',
  defensive: 'Defense',
  interceptions: 'Interceptions',
  kickReturns: 'Kick returns',
  puntReturns: 'Punt returns',
  kicking: 'Kicking',
  punting: 'Punting',
}

export function BoxScore({ raw, game }: { raw: Any; game: Game }) {
  const [side, setSide] = useState<'away' | 'home'>('away')
  const players: Any[] = raw.boxscore?.players ?? []
  if (!players.length) return <Empty>No box score yet.</Empty>
  const groups: Any[] = (forSide(players, game[side])?.statistics ?? []).filter((g: Any) => g.athletes?.length)
  return (
    <View style={{ gap: 14 }}>
      <Tabs value={side} onChange={setSide} options={(['away', 'home'] as const).map((which) => ({ value: which, label: game[which].name }))} />
      <Sections>
        {groups.map((g, i) => (
          <Section key={g.name ?? i} title={GROUP_TITLES[g.name] ?? (game.league === 'nba' ? game[side].name : g.name)}>
            <PlayerStats group={g} league={game.league} />
          </Section>
        ))}
      </Sections>
    </View>
  )
}

function PlayerStats({ group, league }: { group: Any; league: string }) {
  const labels: string[] = (group.labels ?? group.names ?? []).map(statHead)
  const athletes: Any[] = group.athletes ?? []
  const nba = league === 'nba'
  const starters = nba ? athletes.filter((a) => a.starter) : athletes
  const bench = athletes.filter((a) => !starters.includes(a))
  const row = (a: Any): TableRow => ({
    key: String(a.athlete?.id),
    href: `/player/${league}/${a.athlete?.id}`,
    left: a.athlete?.shortName ?? a.athlete?.displayName,
    tag: a.athlete?.position?.abbreviation ?? (a.athlete?.jersey && `#${a.athlete.jersey}`),
    cells: labels.map((_, i) => a.stats?.[i]),
    note: a.didNotPlay || !a.stats?.length ? (a.reason ? a.reason[0].toUpperCase() + a.reason.slice(1).toLowerCase() : 'Did not play') : undefined,
  })
  return (
    <StatTable
      headLeft={nba ? 'Starters' : undefined}
      headers={labels}
      minLeft={144}
      boldCols={labels.flatMap((l, i) => (l === 'PTS' ? [i] : []))}
      rows={[
        ...starters.map(row),
        ...(bench.length ? [{ key: 'bench', left: <Muted>Bench</Muted>, cells: [], note: ' ' }] : []),
        ...bench.map(row),
        ...(group.totals?.some(Boolean) ? [{ key: 'totals', left: 'Team', cells: group.totals as string[], bold: true }] : []),
      ]}
    />
  )
}
