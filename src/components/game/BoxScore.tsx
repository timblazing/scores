import { useState } from 'react'
import { Link } from 'react-router'
import type { Game } from '@/lib/espn'
import { LeadCell, LeadHeading, StatCells, StatTable } from '../StatTable'
import { Card, Empty, Logo, Segmented } from '../ui'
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
  if (!players.length) return <Empty>Box score will appear once the game starts.</Empty>
  const groups: Any[] = forSide(players, game[side])?.statistics ?? []

  return (
    <div className="space-y-3">
      <Segmented
        value={side}
        onChange={setSide}
        options={(['away', 'home'] as const).map((which) => ({
          value: which,
          label: (
            <>
              <Logo src={game[which].logo} alt="" size={18} />
              {game[which].name}
            </>
          ),
        }))}
      />
      {groups
        .filter((g) => g.athletes?.length)
        .map((g, i) => (
          <PlayerStats key={g.name ?? i} group={g} league={game.league} title={GROUP_TITLES[g.name] ?? (game.league === 'nba' ? undefined : g.name)} />
        ))}
    </div>
  )
}

function PlayerStats({ group, league, title }: { group: Any; league: string; title?: string }) {
  const labels: string[] = group.labels ?? group.names ?? []
  const athletes: Any[] = group.athletes
  const starters = league === 'nba' ? athletes.filter((a) => a.starter) : athletes
  const bench = athletes.filter((a) => !starters.includes(a))
  const row = (a: Any) => <PlayerRow key={a.athlete?.id} a={a} league={league} labels={labels} />

  return (
    <Card title={title}>
      <StatTable labels={labels} lead={<LeadHeading>{league === 'nba' && 'Starters'}</LeadHeading>}>
        {starters.map(row)}
        {bench.length > 0 && (
          <tr className="border-t border-line text-[11px] text-ink-muted">
            <td className="sticky left-0 bg-panel pt-3 pb-1 pl-4">Bench</td>
            <td colSpan={labels.length} />
          </tr>
        )}
        {bench.map(row)}
        {group.totals?.some(Boolean) && (
          <tr className="border-t border-line-strong font-semibold">
            <LeadCell>Team</LeadCell>
            <StatCells values={group.totals} />
          </tr>
        )}
      </StatTable>
    </Card>
  )
}

function PlayerRow({ a, league, labels }: { a: Any; league: string; labels: string[] }) {
  const { id, shortName, displayName, position, jersey } = a.athlete ?? {}
  return (
    <tr className="border-t border-line">
      <LeadCell className="max-w-[150px] pr-2">
        <Link to={`/${league}/player/${id}`} className="block truncate">
          <span className="font-medium">{shortName ?? displayName}</span>
          <span className="ml-1.5 text-[11px] text-ink-muted">{position?.abbreviation ?? (jersey && `#${jersey}`)}</span>
        </Link>
      </LeadCell>
      {a.didNotPlay || !a.stats?.length ? (
        <td colSpan={labels.length} className="py-2 pr-4 text-left text-[12px] text-ink-muted">
          {a.reason ? titleCase(a.reason) : 'Did not play'}
        </td>
      ) : (
        <StatCells values={a.stats} bold={(i) => labels[i] === 'PTS'} />
      )}
    </tr>
  )
}

const titleCase = (s: string) => s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase())
