import type { Game } from '@/lib/espn'
import { Section } from '../ui'
import { StatTable } from '../StatTable'

type Any = any

const COLUMNS: [string, string][] = [
  ['CONF', 'CONF'],
  ['overall', 'OVR'],
  ['W', 'W'],
  ['L', 'L'],
  ['T', 'T'],
  ['PCT', 'PCT'],
  ['GB', 'GB'],
]

const stat = (e: Any, key: string): string | undefined => e.stats?.find((x: Any) => x.abbreviation === key)?.displayValue

/** The two teams' divisions or conferences, their own rows in bold. */
export function Standings({ raw, game }: { raw: Any; game: Game }) {
  const groups: Any[] = (raw.standings?.groups ?? []).filter((g: Any) => g.standings?.entries?.length)
  return groups.map((g, i) => {
    const entries: Any[] = g.standings.entries
    const columns = COLUMNS.filter(([key]) => entries.some((e) => stat(e, key) != null)).filter(([key]) => key !== 'T' || entries.some((e) => Number(stat(e, 'T')) > 0))
    return (
      <Section key={i} title={String(g.divisionHeader ?? g.header ?? raw.standings.header ?? 'Standings')}>
        <StatTable
          headers={columns.map(([, label]) => label)}
          rows={entries.map((e) => ({
            key: String(e.id),
            href: `/team/${game.league}/${e.id}`,
            left: e.team,
            bold: String(e.id) === game.home.id || String(e.id) === game.away.id,
            cells: columns.map(([key]) => stat(e, key)),
          }))}
        />
      </Section>
    )
  })
}
