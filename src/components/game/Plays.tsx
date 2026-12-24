import clsx from 'clsx'
import { useState } from 'react'
import { teamLogo, type Game } from '@/lib/espn'
import { sentence, type LiveDrive } from '@/lib/football'
import { Icon } from '../Icon'
import { Empty, Logo, Tabs } from '../ui'
import { Field } from './Field'
import { periodLabel } from './period'

type Any = any

export function Plays({ raw, game, drive }: { raw: Any; game: Game; drive?: LiveDrive }) {
  if (raw.plays?.length) return <PlayList raw={raw} game={game} />
  if (raw.drives?.previous?.length || raw.drives?.current)
    return (
      <>
        {drive && <Field game={game} drive={drive} />}
        <DriveList raw={raw} game={game} />
      </>
    )
  return <Empty>No plays yet.</Empty>
}

/** Basketball: every play in a period. */
function PlayList({ raw, game }: { raw: Any; game: Game }) {
  const periods = [...new Set<number>(raw.plays.map((p: Any) => p.period?.number))].filter(Boolean)
  const [picked, setPeriod] = useState<string>()
  const [show, setShow] = useState<'all' | 'scores'>('all')
  const period = picked ?? String(periods.at(-1) ?? 1)
  const plays = raw.plays.filter((p: Any) => String(p.period?.number) === period && (show === 'all' || p.scoringPlay)).reverse()

  return (
    <>
      <div className="flex justify-between gap-6 border-b-2 border-ink pb-2">
        <Tabs label="Period" className="min-w-0" value={period} onChange={setPeriod} options={periods.map((p) => ({ value: String(p), label: periodLabel(p) }))} />
        <Tabs
          label="Show"
          value={show}
          onChange={setShow}
          options={[
            { value: 'all', label: 'All' },
            { value: 'scores', label: 'Scores' },
          ]}
        />
      </div>
      <ol>
        {plays.map((p: Any) => {
          const side = [game.away, game.home].find((s) => s.id === p.team?.id)
          return (
            <li key={p.id} className="grid grid-cols-[44px_24px_minmax(0,1fr)_auto] items-center gap-3 border-b border-line py-2.5">
              <span className="text-small text-mute tnum">{p.clock?.displayValue}</span>
              <Logo src={side?.logo} alt={side?.abbr} />
              <span className={clsx(p.scoringPlay ? 'font-semibold' : 'text-mute')}>{p.text}</span>
              <b className={clsx('display text-row', !p.scoringPlay && 'text-mute')}>
                {p.awayScore}–{p.homeScore}
              </b>
            </li>
          )
        })}
      </ol>
      {!plays.length && <Empty>No scores yet.</Empty>}
    </>
  )
}

/** Football: drives, newest first, that open to their plays. */
function DriveList({ raw, game }: { raw: Any; game: Game }) {
  const { previous = [], current } = raw.drives
  // ESPN can list the live drive in both places.
  const drives: Any[] = [...previous, ...(current && !previous.some((d: Any) => d.id === current.id) ? [current] : [])].reverse()
  const [open, setOpen] = useState<string | null>(drives[0]?.id ?? null)

  return (
    <ul className="border-t-2 border-ink">
      {drives.map((d) => {
        const isOpen = open === d.id
        const last = d.plays?.at(-1)
        return (
          <li key={d.id} className="border-b border-line">
            <button type="button" onClick={() => setOpen(isOpen ? null : d.id)} aria-expanded={isOpen} className="grid w-full grid-cols-[28px_minmax(0,1fr)_auto_16px] items-center gap-3 py-2.5 text-left">
              <Logo src={teamLogo(game.league, d.team?.abbreviation, 56, d.team?.id)} alt={d.team?.abbreviation} size={28} />
              <span className="min-w-0">
                <span className="display block truncate text-row">{d.displayResult ?? d.result ?? 'Now'}</span>
                <span className="block truncate text-small text-mute">{d.description}</span>
              </span>
              <b className={clsx('display text-row', !d.isScore && 'text-mute')}>{last && `${last.awayScore}–${last.homeScore}`}</b>
              <Icon name="down" size={16} className={clsx('text-mute', isOpen && 'rotate-180')} />
            </button>
            {isOpen && (
              <ol className="space-y-3 pt-1 pb-4 pl-10">
                {[...(d.plays ?? [])].reverse().map((p: Any) => (
                  <li key={p.id}>
                    <div className="text-small text-mute">
                      {[p.start?.downDistanceText, `${periodLabel(p.period?.number)} ${p.clock?.displayValue ?? ''}`].filter(Boolean).join(', ')}
                    </div>
                    <div className={clsx(p.scoringPlay && 'font-semibold')}>{p.text ?? sentence(p.type?.text ?? '')}</div>
                  </li>
                ))}
              </ol>
            )}
          </li>
        )
      })}
    </ul>
  )
}
