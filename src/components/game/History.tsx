import clsx from 'clsx'
import { Link } from 'react-router'
import { headshot, teamLogo, type Game } from '@/lib/espn'
import { shortDate, ymd } from '@/lib/format'
import { injuryText } from '@/lib/gameText'
import { ownResult } from '@/lib/players'
import { gameHref } from '../GameRow'
import { Headshot, injuryTone, Logo, PersonText, personRow, Section } from '../ui'
import { forSide, TeamHeading } from './teams'

type Any = any

const day = (iso: string) => shortDate(ymd(new Date(iso)))

export function LastFive({ raw, game }: { raw: Any; game: Game }) {
  const teams: Any[] = raw.lastFiveGames ?? []
  if (!teams.some((t) => t.events?.length)) return null
  return (
    <Section title="Last five games">
      <div className="grid gap-x-column gap-y-4 sm:max-lg:grid-cols-2">
        {[game.away, game.home].map((side) => (
          <div key={side.id} className="min-w-0">
            <TeamHeading side={side} />
            <div className="divide-y divide-line">
              {(forSide(teams, side)?.events ?? []).map((e: Any) => (
                <Link key={e.id} to={gameHref({ league: game.league, id: e.id })} className="flex h-9 items-center gap-2 text-small whitespace-nowrap">
                  <span className="w-12 text-mute">{day(e.gameDate)}</span>
                  <Logo src={teamLogo(game.league, e.opponent?.abbreviation, 40, e.opponent?.id)} size={20} />
                  <span className="font-semibold">
                    {e.atVs === '@' && 'at '}
                    {e.opponent?.abbreviation}
                  </span>
                  <span className={clsx('ml-auto tnum', e.gameResult === 'W' ? 'text-good' : e.gameResult === 'L' && 'text-bad')}>
                    {ownResult(e)}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Section>
  )
}

/** This season's games between the two teams, when there's more than one. */
export function SeasonSeries({ raw, game }: { raw: Any; game: Game }) {
  const s = raw.seasonseries?.[0]
  if (!(s?.events?.length > 1)) return null
  return (
    <Section title="Season series" note={s.summary}>
      <div className="divide-y divide-line">
        {s.events.map((e: Any) => {
          const status = e.statusType ?? e.status?.type
          const [away, home] = ['away', 'home'].map((which) => {
            const c = e.competitors?.find((x: Any) => x.homeAway === which)
            return { abbr: c?.team?.abbreviation, logo: teamLogo(game.league, c?.team?.abbreviation, 48, c?.team?.id), score: status?.completed || status?.state === 'in' || Number(c?.score) > 0 ? c?.score : undefined }
          })
          return (
            <Link
              key={e.id}
              to={gameHref({ league: game.league, id: e.id })}
              aria-current={String(e.id) === game.id ? 'page' : undefined}
              className="grid h-11 grid-cols-[1fr_auto_1fr] items-center gap-3"
            >
              {[away, home].map((t, i) => (
                <span key={i} className={clsx('flex items-center gap-2.5', i && 'order-last flex-row-reverse')}>
                  <Logo src={t.logo} />
                  <span className="display text-row">{t.abbr}</span>
                  <b className="display text-row">{t.score}</b>
                </span>
              ))}
              <span className="text-small text-mute">{String(e.id) === game.id ? 'This game' : status?.state === 'in' ? status.shortDetail : day(e.date)}</span>
            </Link>
          )
        })}
      </div>
    </Section>
  )
}

export function Injuries({ raw, game }: { raw: Any; game: Game }) {
  const teams: Any[] = (raw.injuries ?? []).filter((t: Any) => t.injuries?.length)
  if (!teams.length) return null
  return (
    <Section title="Injuries">
      <div className="space-y-5">
        {[game.away, game.home].map((side) => {
          const list: Any[] = forSide(teams, side)?.injuries ?? []
          if (!list.length) return null
          return (
            <div key={side.id}>
              <TeamHeading side={side} />
              {list.map((i) => (
                <Link key={i.athlete?.id + i.status} to={`/${game.league}/player/${i.athlete?.id}`} className={personRow}>
                  <Headshot src={headshot(game.league, i.athlete?.id, 80)} className="h-9 w-11" />
                  <PersonText name={i.athlete?.displayName} meta={[i.athlete?.position?.abbreviation, injuryText(i)].filter(Boolean).join(', ')} />
                  <span className="text-right">
                    <span className={clsx('block font-semibold', injuryTone(i.status))}>{i.status}</span>
                    {i.details?.returnDate && <span className="text-small text-mute">Back {day(i.details.returnDate)}</span>}
                  </span>
                </Link>
              ))}
            </div>
          )
        })}
      </div>
    </Section>
  )
}
