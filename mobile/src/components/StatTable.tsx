import { Link, type Href } from 'expo-router'
import type { ReactNode } from 'react'
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native'
import Svg, { Line } from 'react-native-svg'
import { colors, GUTTER, sizes } from '@/theme'
import { Muted, Text } from './ui'

export interface TableRow {
  key: string
  /** The fixed first column: a name, or anything else. */
  left: ReactNode
  /** Quiet text after the name. */
  tag?: string
  cells: (string | undefined)[]
  /** Colours a cell. */
  tones?: (string | undefined)[]
  href?: Href
  /** Replaces the cells with a single muted note. */
  note?: string
  bold?: boolean
  /** A dashed line under the row: where the playoffs cut off. */
  cut?: boolean
}

const HEAD = 34

/** iOS can't dash one side of a border. */
const Dashes = () => (
  <Svg width="100%" height={2} style={{ position: 'absolute', top: -1, left: 0, right: 0 }}>
    <Line x1="0" y1="1" x2="100%" y2="1" stroke={colors.mute} strokeWidth={2} strokeDasharray="6 4" />
  </Svg>
)

/**
 * A table whose first column stays put while the stat columns scroll sideways when they don't fit.
 * When they do, the first column takes the room that's left. Rows have a fixed height so both halves stay aligned.
 */
export function StatTable({ headLeft, headers, rows, rowHeight = 36, minLeft = 128, boldCols = [] }: { headLeft?: string; headers: string[]; rows: TableRow[]; rowHeight?: number; minLeft?: number; boldCols?: number[] }) {
  // Digits in the text font are about 8.4 wide at this size.
  const widths = headers.map((h, i) => Math.max(h.length * 9.5, ...rows.map((r) => (r.cells[i] ?? '–').length * 8.4)) + 14)
  const page = useWindowDimensions().width - 2 * GUTTER
  const left = Math.max(minLeft, Math.floor(page - widths.reduce((a, b) => a + b, 0)))
  const half = (r: TableRow, i: number, child: ReactNode) => {
    const row = (
      <View style={{ height: rowHeight, justifyContent: 'center', borderTopWidth: 1, borderTopColor: colors.line }}>
        {i > 0 && rows[i - 1].cut ? <Dashes /> : null}
        {child}
      </View>
    )
    return r.href ? (
      <Link key={r.key} href={r.href} asChild>
        <Pressable>{row}</Pressable>
      </Link>
    ) : (
      <View key={r.key}>{row}</View>
    )
  }

  return (
    <View style={{ flexDirection: 'row' }}>
      <View style={{ width: left }}>
        <View style={{ height: HEAD, justifyContent: 'center' }}>
          <Muted size={sizes.small}>{headLeft}</Muted>
        </View>
        {rows.map((r, i) =>
          half(
            r,
            i,
            typeof r.left === 'string' ? (
              <Text strong numberOfLines={1}>
                {r.left}
                {r.tag ? <Muted size={sizes.caption}> {r.tag}</Muted> : null}
              </Text>
            ) : (
              r.left
            ),
          ),
        )}
      </View>
      <ScrollView horizontal bounces={false} showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ flexGrow: 1 }}>
          <View style={{ flexDirection: 'row', height: HEAD, alignItems: 'center', justifyContent: 'flex-end' }}>
            {headers.map((h, i) => (
              <Muted key={i} size={sizes.small} numberOfLines={1} style={{ width: widths[i], textAlign: 'right' }}>
                {h}
              </Muted>
            ))}
          </View>
          {rows.map((r, i) =>
            half(
              r,
              i,
              r.note ? (
                <Muted size={sizes.small} numberOfLines={1} style={{ textAlign: 'right' }}>
                  {r.note}
                </Muted>
              ) : (
                <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
                  {headers.map((_, c) => (
                    <Text key={c} tnum numberOfLines={1} size={sizes.small} strong={r.bold || boldCols.includes(c)} color={r.tones?.[c]} style={{ width: widths[c], textAlign: 'right' }}>
                      {r.cells[c] ?? '–'}
                    </Text>
                  ))}
                </View>
              ),
            ),
          )}
        </View>
      </ScrollView>
    </View>
  )
}
