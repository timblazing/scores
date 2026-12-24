import { memo } from 'react'
import { useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Path } from 'react-native-svg'
import { cellPaths, SKY_CELL, SKY_SIZE, skyCells } from '@/lib/dither'
import type { Sky as SkyColors } from '@/lib/sky'
import { teamsSky } from '@/lib/teamSky'

export const QUIET_SKY = teamsSky([])

/** The status bar the sizes in shared/dither.ts were drawn with. A taller one makes the band taller, all of it solid. */
const DRAWN_STATUS_BAR = 54

/** A seam moves a percent at a time, so a win chance that barely changed doesn't redraw the sky. */
const seams = (stops: number[]) => stops.map((s) => Math.round(s * 100) / 100)

interface Props {
  sky: SkyColors
  /** Pages with a bar of buttons get the taller band. */
  back?: boolean
}

/** The page's one band of colour, behind the status bar. It stands still: it's drawn again only when its colours or seams change. */
export function Sky({ sky, back }: Props) {
  const { width } = useWindowDimensions()
  const { top } = useSafeAreaInsets()
  const size = back ? SKY_SIZE.phoneBack : SKY_SIZE.phone
  const inset = Math.round(top) - DRAWN_STATUS_BAR
  return <Band width={width} height={size.height + inset} solid={size.solid + inset} end={size.end + inset} colors={sky.colors.join()} stops={seams(sky.stops).join()} />
}

// Colours and stops come in as strings, so a new sky object that looks the same is skipped.
const Band = memo(function Band({ width, height, solid, end, colors, stops }: { width: number; height: number; solid: number; end: number; colors: string; stops: string }) {
  const cols = Math.ceil(width / SKY_CELL)
  const rows = Math.ceil(height / SKY_CELL)
  const fills = colors.split(',')
  const cells = skyCells({ cols, rows, solid, end, stops: stops ? stops.split(',').map(Number) : [] })
  return (
    <Svg width={cols * SKY_CELL} height={rows * SKY_CELL} pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0 }}>
      {cellPaths(cells, cols, SKY_CELL, fills.length).map((d, i) => (
        <Path key={i} d={d} fill={fills[i]} />
      ))}
    </Svg>
  )
})

/** The sky's plain colours, behind the page, for when it's pulled down past its top. */
export function SkyBeyond({ sky }: { sky: SkyColors }) {
  const edges = [0, ...seams(sky.stops), 1]
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '50%', flexDirection: 'row' }}>
      {sky.colors.map((color, i) => (
        <View key={i} style={{ flex: edges[i + 1] - edges[i], backgroundColor: color }} />
      ))}
    </View>
  )
}
