import { View } from 'react-native'
import type { Game, OddsLine } from '@/lib/espn'
import { ROW, ruled, sizes } from '@/theme'
import { Display, Muted, Rows, Section, Text } from '../ui'
import { SplitBar } from './SplitBar'

type Any = any

const MARKETS = [
  { label: 'Spread', value: (l: OddsLine) => l.spread, price: (l: OddsLine) => l.spreadOdds },
  { label: 'Total', value: (l: OddsLine) => l.total, price: (l: OddsLine) => l.totalOdds },
  { label: 'Moneyline', value: (l: OddsLine) => l.ml, price: () => undefined },
]

/** The betting lines, live ones during a game, and before kickoff each side's chance to win. */
export function Odds({ raw, game }: { raw: Any; game: Game }) {
  const o = game.odds
  const chance = game.state === 'pre' ? Math.round(raw.predictor?.homeTeam?.gameProjection) : NaN
  const total = (prefix: string) => (o?.overUnder != null ? `${prefix}${o.overUnder}` : undefined)
  const close: Record<'away' | 'home', OddsLine> = {
    away: { spread: o?.awaySpread, spreadOdds: o?.awaySpreadOdds, total: total('o'), totalOdds: o?.overOdds, ml: o?.awayML },
    home: { spread: o?.homeSpread, spreadOdds: o?.homeSpreadOdds, total: total('u'), totalOdds: o?.underOdds, ml: o?.homeML },
  }
  const live = game.state === 'in' ? o?.live : undefined
  const now = live ?? close
  // Where the line started: the closing one during a game, the opening one otherwise.
  const before = live ? close : o?.open
  const lines = MARKETS.filter((m) => m.value(now.away) || m.value(now.home))
  if (!chance && !lines.length) return null
  return (
    <Section title={chance ? 'Win chance' : live ? 'Live odds' : 'Odds'} note={!chance ? o?.provider : undefined}>
      {chance > 0 ? (
        <View style={[{ paddingTop: 14, paddingBottom: 16, gap: 10 }, lines.length > 0 && ruled]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {[
              { side: game.away, pct: 100 - chance },
              { side: game.home, pct: chance },
            ].map(({ side, pct }, i) => (
              <View key={side.id} style={{ alignItems: i ? 'flex-end' : 'flex-start', gap: 2 }}>
                <Display size={sizes.stat}>{pct}%</Display>
                <Muted size={sizes.small}>{side.name}</Muted>
              </View>
            ))}
          </View>
          <SplitBar away={100 - chance} home={chance} />
        </View>
      ) : null}
      {lines.length ? (
        <>
          <View style={[{ flexDirection: 'row', paddingTop: 12, paddingBottom: 8 }, ruled]}>
            <Muted size={sizes.small} numberOfLines={1} style={{ flex: 1 }}>
              {chance > 0 ? o?.provider : ''}
            </Muted>
            {[game.away, game.home].map((s) => (
              <Muted key={s.id} size={sizes.small} style={{ flex: 1, textAlign: 'right' }}>
                {s.abbr}
              </Muted>
            ))}
          </View>
          <Rows>
            {lines.map((m) => (
              <View key={m.label} style={{ flexDirection: 'row', paddingVertical: ROW }}>
                <Muted style={{ flex: 1 }}>{m.label}</Muted>
                {(['away', 'home'] as const).map((s) => {
                  const was = before && m.value(before[s])
                  const is = m.value(now[s])
                  const price = m.price(now[s])
                  return (
                    <View key={s} style={{ flex: 1, alignItems: 'flex-end', gap: 1 }}>
                      <Text strong tnum numberOfLines={1}>
                        {is ?? '–'}
                        {price ? <Muted size={sizes.small}> {price}</Muted> : null}
                      </Text>
                      {was && was !== is ? (
                        <Muted tnum size={sizes.caption}>
                          {live ? 'Closed' : 'Opened'} {was}
                        </Muted>
                      ) : null}
                    </View>
                  )
                })}
              </View>
            ))}
          </Rows>
        </>
      ) : null}
    </Section>
  )
}
