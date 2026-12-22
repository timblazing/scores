import clsx from 'clsx'
import { Link } from 'react-router'
import { headshot, teamLogo, type Game } from '@/lib/espn'
import { monthDay } from '@/lib/format'
import { Card, Headshot, Logo } from '../ui'
import { forSide, TeamHeading } from './teams'

type Any = any

export function LastFive({ raw, game }: { raw: Any; game: Game }) {
  const teams: Any[] = raw.lastFiveGames ?? []
  if (!teams.length) return null
  return (
    <Card title="Last five games">
      <div className="grid gap-4 px-4 pb-4 sm:grid-cols-2 lg:grid-cols-1">
        {[game.away, game.home].map((side) => {
          const t = forSide(teams, side)
          if (!t?.events?.length) return null
          return (
            <div key={side.id}>
              <TeamHeading side={side} />
              <table className="w-full text-[13px]">
                <tbody>
                  {t.events.map((e: Any) => (
                    <tr key={e.id} className="border-t border-line">
                      <td className="w-14 py-1.5 pr-2 font-mono text-[12px] whitespace-nowrap text-ink-muted tnum">{monthDay(e.gameDate)}</td>
                      <td className="py-1.5">
                        <Link to={`/${game.league}/game/${e.id}`} className="flex items-center gap-1.5">
                          <span className="w-5 font-mono text-[12px] text-ink-muted">{e.atVs}</span>
                          <Logo src={teamLogo(game.league, e.opponent?.abbreviation, 32, e.opponent?.id)} alt="" size={16} />
                          {e.opponent?.abbreviation}
                        </Link>
                      </td>
                      <td className="py-1.5 text-right font-mono text-[12px] whitespace-nowrap tnum">
                        <span className={e.gameResult === 'W' ? 'text-good' : e.gameResult === 'L' ? 'text-bad' : 'text-ink-soft'}>{e.gameResult}</span>{' '}
                        {e.score}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

/** This season's games between the two teams, when there's more than one. */
export function SeasonSeries({ raw, game }: { raw: Any; game: Game }) {
  const s = raw.seasonseries?.[0]
  if (!(s?.events?.length > 1)) return null
  return (
    <Card title={s.title ?? 'Season series'} action={s.summary && <span className="text-xs text-ink-soft">{s.summary}</span>}>
      <div className="divide-y divide-line">
        {s.events.map((e: Any) => {
          const away = e.competitors?.find((c: Any) => c.homeAway === 'away')
          const home = e.competitors?.find((c: Any) => c.homeAway === 'home')
          const status = e.statusType ?? e.status?.type
          const score = (c: Any) => (status?.completed || Number(c?.score) > 0 ? <span className="font-mono font-medium tnum">{c?.score}</span> : c?.team?.abbreviation)
          return (
            <Link
              key={e.id}
              to={`/${game.league}/game/${e.id}`}
              className={clsx('flex items-center justify-between px-4 py-2.5 text-[14px]', String(e.id) === game.id && 'bg-selected/60')}
            >
              <span className="flex w-20 items-center gap-2">
                <Logo src={teamLogo(game.league, away?.team?.abbreviation, 32, away?.team?.id)} alt="" size={20} />
                {score(away)}
              </span>
              <span className="text-[12px] text-ink-soft">{status?.shortDetail}</span>
              <span className="flex w-20 items-center justify-end gap-2">
                {score(home)}
                <Logo src={teamLogo(game.league, home?.team?.abbreviation, 32, home?.team?.id)} alt="" size={20} />
              </span>
            </Link>
          )
        })}
      </div>
    </Card>
  )
}

export function Injuries({ raw, game }: { raw: Any; game: Game }) {
  const teams: Any[] = (raw.injuries ?? []).filter((t: Any) => t.injuries?.length)
  if (!teams.length) return null
  return (
    <Card title="Injury report">
      <div className="space-y-4 px-4 pb-4">
        {[game.away, game.home].map((side) => {
          const t = forSide(teams, side)
          if (!t) return null
          return (
            <div key={side.id}>
              <TeamHeading side={side} />
              <ul className="divide-y divide-line">
                {t.injuries.map((i: Any) => (
                  <li key={i.athlete?.id + i.status}>
                    <Link to={`/${game.league}/player/${i.athlete?.id}`} className="flex items-center gap-2.5 py-2">
                      <Headshot src={headshot(game.league, i.athlete?.id, 64)} alt="" size={28} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-medium sm:text-[14px]">
                          {i.athlete?.displayName} <span className="text-[12px] font-normal text-ink-muted">{i.athlete?.position?.abbreviation}</span>
                        </div>
                        <div className="truncate text-[12px] text-ink-soft">{[i.details?.type, i.details?.detail].filter(Boolean).join(' · ') || i.type?.description}</div>
                      </div>
                      <div className="text-right">
                        <div className={clsx('text-[12px] font-medium sm:text-[13px]', /out|injured reserve/i.test(i.status) ? 'text-bad' : 'text-warn')}>{i.status}</div>
                        {i.details?.returnDate && <div className="text-[11px] text-ink-muted">Est. {monthDay(i.details.returnDate)}</div>}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </Card>
  )
}
