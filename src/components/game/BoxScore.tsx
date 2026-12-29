import clsx from 'clsx'
import { useState } from 'react'
import { Link } from 'react-router'
import type { Game } from '@/lib/espn'
import { statHead } from '@/lib/players'
import { LeadCell, LeadHeading, StatCells, StatTable } from '../StatTable'
import { Empty, Heading, Tabs } from '../ui'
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
    <>
      <Tabs label="Team" className="mb-6" value={side} onChange={setSide} options={(['away', 'home'] as const).map((which) => ({ value: which, label: game[which].name }))} />
      <div className={clsx('-mb-8 gap-x-column', groups.length > 1 && 'lg:columns-2')}>
        {groups.map((g, i) => (
          <section key={g.name ?? i} className="break-inside-avoid pb-8">
            <Heading title={GROUP_TITLES[g.name] ?? (game.league === 'nba' ? game[side].name : g.name)} />
            <PlayerStats group={g} league={game.league} />
          </section>
        ))}
      </div>
    </>
  )
}

function PlayerStats({ group, league }: { group: Any; league: string }) {
  const labels: string[] = (group.labels ?? group.names ?? []).map(statHead)
  const athletes: Any[] = group.athletes
  const starters = league === 'nba' ? athletes.filter((a) => a.starter) : athletes
  const bench = athletes.filter((a) => !starters.includes(a))
  const row = (a: Any) => <PlayerRow key={a.athlete?.id} a={a} league={league} labels={labels} />

  return (
    <StatTable labels={labels} lead={<LeadHeading>{league === 'nba' && 'Starters'}</LeadHeading>}>
      {starters.map(row)}
      {bench.length > 0 && (
        <tr className="border-t border-line text-mute">
          <td className="sticky left-0 bg-ground pt-4 pb-2">Bench</td>
          <td colSpan={labels.length} />
        </tr>
      )}
      {bench.map(row)}
      {group.totals?.some(Boolean) && (
        <tr className="border-t border-line font-semibold">
          <LeadCell>Team</LeadCell>
          <StatCells values={group.totals} />
        </tr>
      )}
    </StatTable>
  )
}

function PlayerRow({ a, league, labels }: { a: Any; league: string; labels: string[] }) {
  const { id, shortName, displayName, position, jersey } = a.athlete ?? {}
  const role = position?.abbreviation ?? (jersey && `#${jersey}`)
  return (
    <tr className="border-t border-line hover:border-ink">
      <LeadCell className="max-w-[170px]">
        <Link to={`/${league}/player/${id}`} className="flex items-baseline gap-1.5">
          <span className="truncate">{shortName ?? displayName}</span>
          {role && <span className="text-caption font-medium text-mute">{role}</span>}
        </Link>
      </LeadCell>
      {a.didNotPlay || !a.stats?.length ? (
        <td colSpan={labels.length} className="pl-3 text-right text-mute">
          {a.reason ? a.reason[0].toUpperCase() + a.reason.slice(1).toLowerCase() : 'Did not play'}
        </td>
      ) : (
        <StatCells values={a.stats} bold={(i) => labels[i] === 'PTS'} />
      )}
    </tr>
  )
}
