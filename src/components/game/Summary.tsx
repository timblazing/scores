import { teamLogo, type Game, type Side } from '@/lib/espn'
import { dateTime } from '@/lib/format'
import { Card, Logo } from '../ui'
import { periodLabel } from './period'

type Any = any

/** Points by period. */
export function LineScore({ game }: { game: Game }) {
  if (!game.home.linescores.length) return null
  const n = Math.max(4, game.home.linescores.length, game.away.linescores.length)
  const cols = Array.from({ length: n }, (_, i) => i + 1)
  const row = (s: Side) => (
    <tr>
      <td className="py-1.5 pr-3">
        <span className="flex items-center gap-2 font-medium">
          <Logo src={s.logo} alt="" size={20} />
          {s.abbr}
        </span>
      </td>
      {cols.map((c) => (
        <td key={c} className="py-1.5 text-center font-mono text-[13px] text-ink-soft tnum">
          {s.linescores[c - 1] ?? '-'}
        </td>
      ))}
      <td className="py-1.5 text-center font-mono font-medium tnum">{s.score}</td>
    </tr>
  )
  return (
    <Card>
      <table className="w-full px-4 text-[14px]">
        <thead>
          <tr className="font-mono text-[11px] text-ink-muted">
            <th className="pt-3 pb-1 pl-4 text-left font-normal" />
            {cols.map((c) => (
              <th key={c} className="w-8 pt-3 pb-1 font-normal">
                {c <= 4 ? c : periodLabel(game.league, c)}
              </th>
            ))}
            <th className="w-12 pt-3 pr-4 pb-1 font-normal">T</th>
          </tr>
        </thead>
        <tbody className="[&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_tr:last-child_td]:pb-3">
          {row(game.away)}
          {row(game.home)}
        </tbody>
      </table>
    </Card>
  )
}

/** Football only: every score in order. */
export function ScoringSummary({ raw, game }: { raw: Any; game: Game }) {
  const plays: Any[] = raw.scoringPlays ?? []
  if (!plays.length) return null
  return (
    <Card title="Scoring summary">
      <ul className="divide-y divide-line">
        {plays.map((p) => (
          <li key={p.id} className="flex items-start gap-3 px-4 py-3">
            <Logo src={teamLogo(game.league, p.team?.abbreviation, 48, p.team?.id)} alt={p.team?.abbreviation ?? ''} size={24} />
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold">{p.type?.text}</div>
              <div className="text-[13px] text-ink-soft">{p.text}</div>
              <div className="mt-0.5 text-[11px] text-ink-muted">
                {periodLabel(game.league, p.period?.number)} · {p.clock?.displayValue}
              </div>
            </div>
            <div className="font-mono text-[13px] font-medium tnum">
              {p.awayScore}-{p.homeScore}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export function GameInfo({ raw, game }: { raw: Any; game: Game }) {
  const gi = raw.gameInfo ?? {}
  const v = gi.venue
  const where = [v?.address?.city, v?.address?.state].filter(Boolean).join(', ')
  const officials = (gi.officials ?? []).map((o: Any) => o.displayName).filter(Boolean)
  const items = [
    ['Event', game.note],
    ['Date', dateTime(game.date)],
    ['Venue', v?.fullName ? `${v.fullName}${where ? `, ${where}` : ''}` : undefined],
    ['TV', game.broadcast],
    ['Weather', gi.weather ? `${gi.weather.temperature ?? ''}° ${gi.weather.displayValue ?? ''}`.trim() : undefined],
    ['Attendance', gi.attendance ? Number(gi.attendance).toLocaleString() : undefined],
    ['Officials', officials.length ? officials.join(', ') : undefined],
  ].filter(([, val]) => val)
  return (
    <Card title="Game info">
      <dl className="divide-y divide-line px-4 pb-1.5 text-[13px] sm:text-[14px]">
        {items.map(([k, val]) => (
          <div key={k} className="flex gap-4 py-2">
            <dt className="w-20 shrink-0 text-ink-muted">{k}</dt>
            <dd>{val}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
