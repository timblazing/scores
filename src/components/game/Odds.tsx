import clsx from 'clsx'
import type { Game, Side } from '@/lib/espn'
import { readable } from '@/lib/format'
import { Card, Logo } from '../ui'

type Any = any
type Odds = NonNullable<Game['odds']>

/** Each betting line with both sides' value and price. */
function oddsLines(o: Odds): { label: string; away: { value?: string; price?: string }; home: { value?: string; price?: string } }[] {
  const total = (prefix: string) => (o.overUnder != null ? `${prefix}${o.overUnder}` : undefined)
  return [
    { label: 'Spread', away: { value: o.awaySpread, price: o.awaySpreadOdds }, home: { value: o.homeSpread, price: o.homeSpreadOdds } },
    { label: 'Total', away: { value: total('o'), price: o.overOdds }, home: { value: total('u'), price: o.underOdds } },
    { label: 'Moneyline', away: { value: o.awayML }, home: { value: o.homeML } },
  ]
}

export function OddsCard({ game }: { game: Game }) {
  const o = game.odds
  if (!o) return null
  const lines = oddsLines(o)
  return (
    <Card title="Odds" action={o.provider && <span className="text-xs text-ink-muted">{o.provider}</span>}>
      <table className="w-full text-[14px]">
        <thead>
          <tr className="text-[12px] text-ink-muted">
            <th className="pb-1 pl-4 text-left font-normal">Team</th>
            {lines.map((l) => (
              <th key={l.label} className="pb-1 font-normal last:pr-4">
                {l.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(['away', 'home'] as const).map((which) => (
            <tr key={which} className="border-t border-line">
              <td className="py-2.5 pl-4">
                <span className="flex items-center gap-2 font-medium">
                  <Logo src={game[which].logo} alt="" size={20} />
                  {game[which].abbr}
                </span>
              </td>
              {lines.map((l) => (
                <td key={l.label} className="py-2 text-center tnum last:pr-4">
                  {l[which].value ?? '-'}
                  {l[which].price && <div className="text-[11px] text-ink-muted">{l[which].price}</div>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}

/** Before kickoff: each side's chance to win and the betting lines, in one card. */
export function Matchup({ raw, game }: { raw: Any; game: Game }) {
  const p = raw.predictor
  const o = game.odds
  const hasChance = !!p?.homeTeam?.gameProjection
  if (!hasChance && !o) return null
  const home = Number(p?.homeTeam?.gameProjection ?? 50)
  const away = Number(p?.awayTeam?.gameProjection ?? 100 - home)
  const lines = o ? oddsLines(o).filter((l) => l.away.value || l.home.value) : []
  return (
    <Card title="Matchup" action={o?.provider && <span className="text-[12px] text-ink-muted">{o.provider}</span>}>
      {hasChance && (
        <div className="px-4 pb-4">
          <div className="mb-2 flex items-end justify-between">
            <TeamChance side={game.away} pct={away} />
            <span className="pb-0.5 text-[11px] text-ink-muted">Win chance</span>
            <TeamChance side={game.home} pct={home} right />
          </div>
          <div className="flex h-1.5 gap-1 overflow-hidden rounded-full">
            <div className="rounded-full" style={{ width: `${away}%`, background: readable(game.away.color) }} />
            <div className="rounded-full" style={{ width: `${home}%`, background: readable(game.home.color) }} />
          </div>
        </div>
      )}
      {lines.length > 0 && (
        <table className="w-full border-t border-line text-[13px] sm:text-[14px]">
          <thead>
            <tr className="font-mono text-[11px] text-ink-muted">
              <th className="py-2 pl-4 text-left font-normal" />
              <th className="w-1/3 py-2 text-right font-normal">{game.away.abbr}</th>
              <th className="w-1/3 py-2 pr-4 text-right font-normal">{game.home.abbr}</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.label} className="border-t border-line">
                <td className="py-2 pl-4 text-ink-soft">{l.label}</td>
                {[l.away, l.home].map((side, i) => (
                  <td key={i} className="py-2 text-right font-mono tnum last:pr-4">
                    {side.value ?? '-'} {side.price && <span className="text-[11px] text-ink-muted">{side.price}</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  )
}

function TeamChance({ side, pct, right }: { side: Side; pct: number; right?: boolean }) {
  return (
    <div className={clsx('flex items-center gap-2', right && 'flex-row-reverse')}>
      <Logo src={side.logo} alt="" size={24} />
      <div className={right ? 'text-right' : undefined}>
        <div className="font-mono text-[22px] leading-none font-medium tnum sm:text-[24px]">{pct.toFixed(1)}%</div>
        <div className="mt-0.5 font-mono text-[11px] text-ink-muted">{side.abbr}</div>
      </div>
    </div>
  )
}
