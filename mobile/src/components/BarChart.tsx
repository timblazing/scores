import { Link, type Href } from 'expo-router'
import { Pressable, View } from 'react-native'
import { colors, sizes } from '@/theme'
import { Display, Muted } from './ui'

export interface Bar {
  id: string
  value: number
  /** Under the bar: the opponent. */
  label?: string
  title: string
  href: Href
}

const LABEL_ROOM = 22

/** A bar per game, white above zero and grey below, each with its value. */
export function BarChart({ bars, signed, height }: { bars: Bar[]; signed?: boolean; height: number }) {
  // One blowout shouldn't flatten every other game.
  const sorted = bars.map((b) => Math.abs(b.value)).sort((a, b) => a - b)
  const cap = signed ? Math.max(30, sorted[Math.floor(sorted.length / 2)] * 2) : Infinity
  const size = (v: number) => Math.max(-cap, Math.min(cap, v))
  const up = Math.max(0, ...bars.map((b) => size(b.value)))
  const down = Math.max(0, ...bars.map((b) => -size(b.value)))
  const room = height - LABEL_ROOM * (down ? 2 : 1)
  const scale = up + down ? room / (up + down) : 0
  const axis = up + down ? LABEL_ROOM + up * scale : height
  return (
    <View style={{ flexDirection: 'row', gap: 4, marginTop: 12 }}>
      {signed ? <View style={{ position: 'absolute', left: 0, right: 0, top: axis, height: 1, backgroundColor: colors.line }} /> : null}
      {bars.map((b) => {
        const bar = Math.max(1, Math.abs(size(b.value)) * scale)
        const above = b.value >= 0
        return (
          <View key={b.id} style={{ flex: 1 }}>
            <Link href={b.href} asChild>
              <Pressable accessibilityLabel={b.title}>
                <View style={{ height }}>
                  <View style={{ position: 'absolute', left: 0, right: 0, height: bar, top: above ? axis - bar : axis, backgroundColor: above ? colors.ink : colors.below }} />
                  {/* Wider than its bar, so a long value isn't cut. */}
                  <View style={{ position: 'absolute', left: -8, right: -8, alignItems: 'center', top: above ? axis - bar - 20 : axis + bar + 4 }}>
                    <Display size={sizes.tab} numberOfLines={1}>
                      {signed && b.value > 0 ? '+' : ''}
                      {b.value}
                    </Display>
                  </View>
                </View>
                {b.label ? (
                  <Muted size={sizes.micro} numberOfLines={1} style={{ marginTop: 6, marginHorizontal: -4, textAlign: 'center' }}>
                    {b.label}
                  </Muted>
                ) : null}
              </Pressable>
            </Link>
          </View>
        )
      })}
    </View>
  )
}
