import { LinearGradient } from 'expo-linear-gradient'
import type { ComponentProps, ReactNode, Ref } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, interpolate, Extrapolation } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { Sky as SkyColors } from '@/lib/sky'
import { colors, GUTTER } from '@/theme'
import { QUIET_SKY, Sky, SkyBeyond } from './Sky'
import { ErrorState, Loading } from './ui'

/** Height of the row of buttons under the status bar on a page with `bar`. */
export const BAR = 44

/** From the status bar to a page's first line. */
const TOP = 78
const TOP_WITH_BAR = 116
const TOP_WITHOUT_SKY = 16

/** The tab bar floats over the page, so every page ends above it. */
const TAB_BAR = 96

/** The sky's fade shows this much of itself before the veil closes over it. */
const VEIL_FADE = 40
const VEIL_EDGE = 16

type ScrollProps = Pick<ComponentProps<typeof Animated.ScrollView>, 'refreshControl' | 'keyboardShouldPersistTaps' | 'keyboardDismissMode'>

/**
 * A page under its sky. The sky scrolls away with the page, then a dark veil keeps the status bar (and the
 * `bar` buttons) readable over what passes behind. `title` shows in the bar once the page's own top is gone; `lead` is always there.
 * Without a sky the page starts right under the status bar.
 */
export function Page({ sky, bar, title, lead, children, bottom = TAB_BAR, scroller, ...scroll }: ScrollProps & { scroller?: Ref<Animated.ScrollView>; sky?: SkyColors; bar?: boolean; title?: ReactNode; lead?: ReactNode; children: ReactNode; bottom?: number }) {
  const insets = useSafeAreaInsets()
  const y = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler((e) => y.set(e.contentOffset.y))
  const top = bar ? TOP_WITH_BAR : sky ? TOP : TOP_WITHOUT_SKY
  const start = bar ? TOP_WITH_BAR - BAR : top
  const veil = useAnimatedStyle(() => ({ opacity: interpolate(y.get(), [Math.max(0, start - VEIL_FADE), start], [0, 1], Extrapolation.CLAMP) }))
  // The top of the page is a team's logo and score; this far down they are behind the veil.
  const heading = useAnimatedStyle(() => ({ opacity: interpolate(y.get(), [190, 220], [0, 1], Extrapolation.CLAMP) }))
  const height = insets.top + (bar ? BAR : 0)

  return (
    <View style={{ flex: 1, backgroundColor: colors.ground }}>
      {sky ? <SkyBeyond sky={sky} /> : null}
      <Animated.ScrollView
        ref={scroller}
        {...scroll}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, backgroundColor: colors.ground, paddingTop: insets.top + top, paddingHorizontal: GUTTER, paddingBottom: insets.bottom + bottom }}
      >
        {sky ? <Sky sky={sky} back={bar} /> : null}
        {children}
      </Animated.ScrollView>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: height + VEIL_EDGE }, veil]}>
        <View style={{ height, backgroundColor: colors.ground }} />
        <LinearGradient colors={[colors.ground, 'rgba(10,10,12,0)']} style={{ height: VEIL_EDGE }} />
        {title ? <Animated.View style={[StyleSheet.absoluteFill, { top: insets.top, height: BAR, alignItems: 'center', justifyContent: 'center' }, heading]}>{title}</Animated.View> : null}
      </Animated.View>
      {lead ? <View style={{ position: 'absolute', top: insets.top, left: GUTTER, height: BAR, justifyContent: 'center' }}>{lead}</View> : null}
    </View>
  )
}

/** Stands in for a page with no data yet: a spinner, or what went wrong. */
export function PagePlaceholder({ query, refreshControl }: { query: { isPending: boolean; error: unknown; refetch: () => void }; refreshControl: ScrollProps['refreshControl'] }) {
  return (
    <Page sky={QUIET_SKY} bar refreshControl={refreshControl}>
      {query.isPending ? <Loading /> : <ErrorState error={query.error} retry={query.refetch} />}
    </Page>
  )
}
