import { useState } from 'react'
import { View } from 'react-native'
import { StatTable, type TableRow } from '@/components/StatTable'
import { Avatar, Display, ErrorState, Fact, Heading, Loading, Muted, Rows, Section, Sections, Tabs, Text } from '@/components/ui'
import type { RosterGrade } from '@/lib/rosteraudit'
import { useSettings } from '@/lib/settings'
import type { FantasyLeague, FantasyTeam } from '@/lib/sleeper'
import { useFantasyTeams, useLeagueHistory, useRosterGrades } from '@/lib/useFantasy'
import { colors, sizes } from '@/theme'
import { RosterAuditCredit } from './RosterAuditCredit'

const byRecord = (a: FantasyTeam, b: FantasyTeam) => b.wins + b.ties / 2 - (a.wins + a.ties / 2) || b.pointsFor - a.pointsFor

type Mode = 'season' | 'power' | 'history'

/** Season standings, plus power rankings and league history when RosterAudit has them. */
export function StandingsView({ league }: { league: FantasyLeague }) {
  const userId = useSettings().sleeper?.userId
  const teams = useFantasyTeams(league.id)
  const grades = useRosterGrades(league.id)
  const history = useLeagueHistory(league.id)
  const [picked, setMode] = useState<Mode>('season')
  // Power only exists for leagues RosterAudit grades (dynasty); All time only when it has the league's history.
  const modes: { value: Mode; label: string }[] = [
    { value: 'season', label: 'Season' },
    ...(grades.data?.length ? [{ value: 'power' as const, label: 'Power' }] : []),
    ...(history.managers.data?.length ? [{ value: 'history' as const, label: 'All time' }] : []),
  ]
  const mode = modes.some((m) => m.value === picked) ? picked : 'season'

  return (
    <View>
      {modes.length > 1 ? <Tabs value={mode} onChange={setMode} options={modes} /> : null}
      {mode === 'power' && grades.data ? <PowerRankings grades={grades.data} teams={teams.data} userId={userId} /> : null}
      {mode === 'history' ? <LeagueHistory history={history} userId={userId} /> : null}
      {mode === 'season' && teams.isPending ? <Loading /> : null}
      {mode === 'season' && teams.isError ? <ErrorState error={teams.error} retry={teams.refetch} from="Sleeper" /> : null}
      {mode === 'season' && teams.data ? <Season league={league} teams={teams.data} userId={userId} /> : null}
    </View>
  )
}

const ROW = 42
/** Room for a team's name. Columns that don't fit beside it scroll. */
const NAME = 196

const TeamName = ({ name, avatar }: { name: string; avatar?: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingRight: 8 }}>
    <Avatar src={avatar} />
    <Display numberOfLines={1} style={{ flexShrink: 1 }}>
      {name}
    </Display>
  </View>
)

const NUMBERS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']

function Season({ league, teams, userId }: { league: FantasyLeague; teams: FantasyTeam[]; userId?: string }) {
  const divisions = Object.entries(league.divisions)
  const table = (list: FantasyTeam[], cut = 0) => {
    const rows: TableRow[] = [...list].sort(byRecord).map((t, i) => ({
      key: String(t.rosterId),
      bold: t.ownerId === userId,
      left: <TeamName name={t.name} avatar={t.avatar} />,
      cells: [`${t.wins}–${t.losses}${t.ties ? `–${t.ties}` : ''}`, Math.round(t.pointsFor).toLocaleString(), // Sleeper writes a streak as "3W".
        t.streak?.replace(/^(\d+)(\w)$/, '$2$1'), Math.round(t.pointsAgainst).toLocaleString()],
      cut: i === cut - 1,
    }))
    return <StatTable headLeft="Team" headers={['W–L', 'PF', 'STRK', 'PA']} rows={rows} rowHeight={ROW} minLeft={NAME} />
  }
  if (divisions.length)
    return (
      <Sections>
        {divisions.map(([n, name]) => (
          <Section key={n} title={name}>
            {table(teams.filter((t) => t.division === Number(n)))}
          </Section>
        ))}
      </Sections>
    )
  const cut = league.playoffTeams < teams.length ? league.playoffTeams : 0
  return (
    <>
      {table(teams, cut)}
      {cut ? (
        <Muted size={sizes.small} style={{ marginTop: 12 }}>
          Top {NUMBERS[cut] ?? cut} make the playoffs
        </Muted>
      ) : null}
    </>
  )
}

/** RosterAudit's power rankings: rank by projected strength now, contender and dynasty grades, and each team's weak spot. */
function PowerRankings({ grades, teams, userId }: { grades: RosterGrade[]; teams?: FantasyTeam[]; userId?: string }) {
  const sorted = [...grades].sort((a, b) => a.powerRank - b.powerRank)
  const team = (g: RosterGrade) => teams?.find((t) => t.rosterId === g.rosterId)
  const rows: TableRow[] = sorted.map((g) => ({
    key: String(g.rosterId),
    bold: g.ownerId === userId,
    left: <TeamName name={team(g)?.name ?? 'Team'} avatar={team(g)?.avatar} />,
    cells: [g.contender, g.dynasty, g.projectedPpg ? g.projectedPpg.toFixed(1) : undefined],
  }))
  const weak = sorted.filter((g) => g.weakness)
  return (
    <Sections>
      <View>
        <StatTable headLeft="Team" headers={['Now', 'Dynasty', 'Proj']} rows={rows} rowHeight={ROW} minLeft={NAME - 16} />
        <RosterAuditCredit prefix="Grades for this season and as a dynasty, and projected points a week. " />
      </View>
      {weak.length ? (
        <Section title="Weak spots">
          <Rows>
            {weak.map((g) => (
              <Fact key={g.rosterId} label={team(g)?.name ?? 'Team'}>
                {g.weakness}
              </Fact>
            ))}
          </Rows>
        </Section>
      ) : null}
    </Sections>
  )
}

/** Every season the league has played: career records, champions, and the record book. Sections without data are left out. */
function LeagueHistory({ history, userId }: { history: ReturnType<typeof useLeagueHistory>; userId?: string }) {
  const managers = [...(history.managers.data ?? [])].sort((a, b) => b.titles - a.titles || b.winPct - a.winPct || b.pointsFor - a.pointsFor)
  const titles = [...(history.titles.data ?? [])].sort((a, b) => Number(b.season) - Number(a.season))
  const records = history.records.data ?? []
  const rows: TableRow[] = managers.map((m) => ({
    key: m.userId,
    bold: m.userId === userId,
    left: <TeamName name={m.name} avatar={m.avatar} />,
    cells: [`${m.wins}–${m.losses}${m.ties ? `–${m.ties}` : ''}`, String(m.titles), Math.round(m.pointsFor).toLocaleString(), String(m.playoffs)],
  }))
  return (
    <Sections>
      <View>
        <StatTable headLeft="Manager" headers={['W–L', 'Titles', 'PF', 'Playoffs']} rows={rows} rowHeight={ROW} minLeft={NAME - 16} />
        <RosterAuditCredit />
      </View>
      {titles.length ? (
        <View>
          <Heading title="Champions" />
          <Rows>
            {titles.map((t) => (
              <Row key={t.season} name={t.champion} meta={t.runnerUp && `beat ${t.runnerUp}`} value={String(t.season)} />
            ))}
          </Rows>
        </View>
      ) : null}
      {records.length ? (
        <View>
          <Heading title="Record book" />
          <Rows>
            {records.map((r) => (
              <Row key={r.label} name={r.label} meta={[r.holder, r.when].filter(Boolean).join(', ')} value={String(r.value)} />
            ))}
          </Rows>
        </View>
      ) : null}
    </Sections>
  )
}

const Row = ({ name, meta, value }: { name: string; meta?: string; value: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 10 }}>
    <View style={{ flex: 1 }}>
      <Text strong numberOfLines={1}>
        {name}
      </Text>
      {meta ? (
        <Muted size={sizes.small} numberOfLines={1}>
          {meta}
        </Muted>
      ) : null}
    </View>
    <Display color={colors.ink}>{value}</Display>
  </View>
)
