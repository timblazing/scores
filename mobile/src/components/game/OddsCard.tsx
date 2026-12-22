import { View } from 'react-native'
import type { Game, OddsLine } from '@/lib/espn'
import { colors } from '@/theme'
import { Divider, Logo, Muted, Text } from '../ui'
import { Section } from './sections'

export function OddsCard({ game }: { game: Game }) {
  const o = game.odds
  if (!o) return null
  const close: { away: OddsLine; home: OddsLine } = {
    away: { spread: o.awaySpread, spreadOdds: o.awaySpreadOdds, total: o.overUnder != null ? `o${o.overUnder}` : undefined, totalOdds: o.overOdds, ml: o.awayML },
    home: { spread: o.homeSpread, spreadOdds: o.homeSpreadOdds, total: o.overUnder != null ? `u${o.overUnder}` : undefined, totalOdds: o.underOdds, ml: o.homeML },
  }
  // Live lines fill the main columns while a game is on; the first column keeps the closing (or opening) line, ESPN-style:
  // the favorite's row shows its spread, the underdog's row the total.
  const live = game.state === 'in' && o.live ? o.live : undefined
  const main = live ?? close
  const ref = live ? close : o.open
  const refLabel = live ? 'Close' : 'Open'
  const favored = (s: 'away' | 'home') => String(ref?.[s].spread ?? close[s].spread ?? '').startsWith('-')
  const cols = [...(ref ? [refLabel] : []), 'Spread', 'Total', 'ML']
  const status = game.state === 'in' ? game.shortDetail.toUpperCase() : game.state === 'post' ? 'FINAL' : ''
  return (
    <Section title="Game odds" action={o.provider ? <Muted style={{ fontSize: 12 }}>Odds by {o.provider}</Muted> : null}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 6 }}>
        <Text style={{ width: 112, fontSize: 11, fontWeight: '700', color: colors.faint }}>{status}</Text>
        {cols.map((h) => (
          <Text key={h} style={{ flex: 1, fontSize: 11, fontWeight: '700', color: colors.faint, textAlign: 'center' }}>
            {h.toUpperCase()}
          </Text>
        ))}
      </View>
      {(['away', 'home'] as const).map((s) => {
        const side = game[s]
        const rec = [side.record, side.confRecord ? `${side.confRecord} Conf` : undefined].filter(Boolean).join(', ')
        return (
          <View key={s}>
            <Divider />
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 11 }}>
              <View style={{ width: 112, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Logo src={side.logo} size={24} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700' }}>{side.abbr}</Text>
                  {rec ? <Muted numberOfLines={1} style={{ fontSize: 10 }}>({rec})</Muted> : null}
                </View>
              </View>
              {ref && (favored(s) ? <Cell v={ref[s].spread} sub={ref[s].spreadOdds} dim /> : <Cell v={ref[s].total} sub={ref[s].totalOdds} dim />)}
              <Cell v={main[s].spread} sub={main[s].spreadOdds} />
              <Cell v={main[s].total} sub={main[s].totalOdds} />
              <Cell v={main[s].ml} />
            </View>
          </View>
        )
      })}
      <Text style={{ paddingHorizontal: 16, paddingTop: 2, paddingBottom: 14, fontSize: 11, color: colors.faint }}>
        Note: Odds and lines subject to change.{live ? ' Live lines.' : ''}
      </Text>
    </Section>
  )
}

function Cell({ v, sub, dim }: { v?: string; sub?: string; dim?: boolean }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text tnum style={{ fontSize: 14, fontWeight: dim ? '400' : '600', color: dim ? colors.muted : colors.fg }}>{v ?? '-'}</Text>
      {sub ? <Text tnum style={{ fontSize: 11, color: colors.faint, marginTop: 1 }}>{sub}</Text> : null}
    </View>
  )
}
