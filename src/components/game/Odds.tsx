import type { Game } from '@/lib/espn'
import { rowLine, Section } from '../ui'
import { SplitBar } from './SplitBar'

type Any = any

/** The betting lines, and before kickoff each side's chance to win. */
export function Odds({ raw, game }: { raw: Any; game: Game }) {
  const o = game.odds
  const chance = game.state === 'pre' ? Math.round(raw.predictor?.homeTeam?.gameProjection) : NaN
  const total = (prefix: string) => (o?.overUnder != null ? `${prefix}${o.overUnder}` : undefined)
  const lines = [
    { label: 'Spread', away: [o?.awaySpread, o?.awaySpreadOdds], home: [o?.homeSpread, o?.homeSpreadOdds] },
    { label: 'Total', away: [total('o'), o?.overOdds], home: [total('u'), o?.underOdds] },
    { label: 'Moneyline', away: [o?.awayML], home: [o?.homeML] },
  ].filter((l) => l.away[0] || l.home[0])
  if (!chance && !lines.length) return null
  return (
    <Section title={chance ? 'Win chance' : 'Odds'} note={!chance && o?.provider}>
      {chance > 0 && (
        <div className={`pt-3.5 pb-4 ${rowLine}`}>
          <div className="mb-2.5 flex justify-between">
            {[
              { side: game.away, pct: 100 - chance },
              { side: game.home, pct: chance },
            ].map(({ side, pct }, i) => (
              <div key={side.id} className={i ? 'text-right' : undefined}>
                <b className="display block text-stat">{pct}%</b>
                <span className="text-small text-mute">{side.name}</span>
              </div>
            ))}
          </div>
          <SplitBar away={100 - chance} home={chance} />
        </div>
      )}
      {lines.length > 0 && (
        <table className="w-full table-fixed tnum">
          <thead className="text-small text-mute">
            <tr>
              <th className="text-left">{chance > 0 && o?.provider}</th>
              <th className="pt-3 pb-2 text-right">{game.away.abbr}</th>
              <th className="pt-3 pb-2 text-right">{game.home.abbr}</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.label} className="border-t border-line">
                <td className="py-[9px] text-mute">{l.label}</td>
                {[l.away, l.home].map(([value, price], i) => (
                  <td key={i} className="text-right font-semibold whitespace-nowrap">
                    {value ?? '–'} {price && <span className="ml-1 text-small font-medium text-mute">{price}</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Section>
  )
}
