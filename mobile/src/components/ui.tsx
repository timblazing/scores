import { HStack, Host, Image as SUIImage, Menu, Picker, Text as SUIText } from '@expo/ui/swift-ui'
import { font, padding, pickerStyle, tag } from '@expo/ui/swift-ui/modifiers'
import { BlurView } from 'expo-blur'
import * as Haptics from 'expo-haptics'
import { Image } from 'expo-image'
import { SymbolView } from 'expo-symbols'
import { useState, type ReactNode } from 'react'
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text as RNText, View, type StyleProp, type TextProps, type ViewStyle } from 'react-native'
import type { LeagueId } from '@/lib/espn'
import { toggleFavorite, useFavorites, type Favorite } from '@/lib/favorites'
import { card, colors } from '@/theme'

/** Text with the app's default color. Use `tnum` for tabular numerals. */
export function Text({ style, tnum, ...rest }: TextProps & { tnum?: boolean }) {
  return <RNText {...rest} style={[{ color: colors.fg, fontSize: 15 }, tnum && { fontVariant: ['tabular-nums'] }, style]} />
}

export const Muted = ({ style, ...rest }: TextProps & { tnum?: boolean }) => <Text {...rest} style={[{ color: colors.muted }, style]} />

export function Logo({ src, size = 32, style }: { src?: string; size?: number; style?: StyleProp<ViewStyle> }) {
  if (!src) return <View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.raised }, style]} />
  return <Image source={src} style={[{ width: size, height: size }, style as object]} contentFit="contain" cachePolicy="memory-disk" recyclingKey={src} />
}

const LEAGUE_SYMBOLS = { nfl: 'football', cfb: 'graduationcap', nba: 'basketball' } as const

/** ESPN has no usable league logos for all three leagues, so rows use an SF Symbol. */
export function LeagueIcon({ league, size = 22, color = colors.muted }: { league: LeagueId; size?: number; color?: string }) {
  return <SymbolView name={LEAGUE_SYMBOLS[league]} size={size} tintColor={color} />
}

/** Round player photo or fantasy avatar. `logo` shows a team logo whole, without the grey disc. */
export function Headshot({ src, size = 40, logo }: { src?: string; size?: number; logo?: boolean }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: logo ? 'transparent' : colors.raised, overflow: 'hidden' }}>
      {src ? <Image source={src} style={{ width: size, height: size }} contentFit={logo ? 'contain' : 'cover'} contentPosition="top" cachePolicy="memory-disk" recyclingKey={src} /> : null}
    </View>
  )
}

export function Card({ children, title, action, style }: { children: ReactNode; title?: ReactNode; action?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[card, style]}>
      {title ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8 }}>
          <Text style={{ fontSize: 17, fontWeight: '600' }}>{title}</Text>
          {action}
        </View>
      ) : null}
      {children}
    </View>
  )
}

export function Divider({ inset = 0 }: { inset?: number }) {
  return <View style={{ height: 0.5, backgroundColor: colors.lineStrong, marginLeft: inset }} />
}

/** Rows separated by hairlines. */
export function Rows({ children }: { children: ReactNode[] | ReactNode }) {
  const items = (Array.isArray(children) ? children : [children]).flat().filter(Boolean)
  return (
    <>
      {items.map((c, i) => (
        <View key={i}>
          {i > 0 && <Divider />}
          {c}
        </View>
      ))}
    </>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <View style={[card, { padding: 28, alignItems: 'center' }]}>
      <Muted style={{ fontSize: 14, textAlign: 'center' }}>{children}</Muted>
    </View>
  )
}

export function Loading() {
  return (
    <View style={{ paddingVertical: 48, alignItems: 'center' }}>
      <ActivityIndicator color={colors.muted} />
    </View>
  )
}

export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  return (
    <View style={[card, { padding: 24, alignItems: 'center', gap: 6 }]}>
      <Text style={{ fontWeight: '600' }}>Couldn’t load this.</Text>
      <Muted style={{ fontSize: 13, textAlign: 'center' }}>{error instanceof Error ? error.message : 'Check your connection and try again.'}</Muted>
      {retry && (
        <Pressable onPress={retry} style={{ marginTop: 10, backgroundColor: colors.raised, paddingHorizontal: 18, paddingVertical: 9, borderRadius: 100 }}>
          <Text style={{ fontSize: 14, fontWeight: '600' }}>Try again</Text>
        </Pressable>
      )}
    </View>
  )
}

/** Follow or unfollow a team: a success tap when following, a lighter one when unfollowing. */
export function toggleFollow(fav: Favorite, following?: boolean) {
  if (following) Haptics.selectionAsync()
  else Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
  toggleFavorite(fav)
}

export function FavButton({ fav, size = 18 }: { fav: Favorite; size?: number }) {
  const { isFav } = useFavorites()
  const on = isFav(fav.league, fav.id)
  return (
    <Pressable
      hitSlop={10}
      onPress={() => toggleFollow(fav, on)}
      accessibilityRole="button"
      accessibilityLabel={on ? `Unfollow ${fav.name}` : `Follow ${fav.name}`}
      style={{ padding: 4 }}
    >
      <SymbolView name={on ? 'star.fill' : 'star'} size={size} tintColor={on ? colors.warn : colors.faint} />
    </Pressable>
  )
}

/**
 * Native SwiftUI segmented control. Falls back to a menu picker when there are too many options to fit.
 */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  maxSegments = 5,
}: {
  value: T
  onChange: (v: T) => void
  options: readonly { value: T; label: string }[]
  maxSegments?: number
}) {
  const menu = options.length > maxSegments
  return (
    <Host style={{ height: menu ? 36 : 34, width: menu ? 180 : undefined, alignSelf: menu ? 'flex-start' : 'stretch' }}>
      <Picker
        modifiers={[pickerStyle(menu ? 'menu' : 'segmented')]}
        label=""
        selection={value}
        onSelectionChange={(v) => {
          Haptics.selectionAsync()
          onChange(v as T)
        }}
      >
        {options.map((o) => (
          <SUIText key={o.value} modifiers={[tag(o.value)]}>
            {o.label}
          </SUIText>
        ))}
      </Picker>
    </Host>
  )
}

/** Native SwiftUI menu for the header that reads "Label ⌄" and lists the options with a checkmark on the current one. */
export function HeaderMenu<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; short?: string }[] }) {
  const current = options.find((o) => o.value === value)
  return (
    <Host matchContents colorScheme="dark">
      <Menu
        label={
          <HStack spacing={5} modifiers={[padding({ horizontal: 12, vertical: 6 })]}>
            <SUIText modifiers={[font({ size: 17, weight: 'semibold' })]}>{current?.short ?? current?.label ?? ''}</SUIText>
            <SUIImage systemName="chevron.down" size={13} color={colors.muted} />
          </HStack>
        }
      >
        <Picker
          label=""
          selection={value}
          onSelectionChange={(v) => {
            Haptics.selectionAsync()
            onChange(v as T)
          }}
        >
          {options.map((o) => (
            <SUIText key={o.value} modifiers={[tag(o.value)]}>
              {o.label}
            </SUIText>
          ))}
        </Picker>
      </Menu>
    </Host>
  )
}

/**
 * Page tabs: plain text, with an underline on the active one. `fill` spreads them over the full width
 * instead of letting them scroll sideways.
 */
export function Tabs<T extends string>({ value, onChange, options, fill }: { value: T; onChange: (v: T) => void; options: readonly { value: T; label: string }[]; fill?: boolean }) {
  const tabs = options.map((o) => {
    const on = o.value === value
    return (
      <Pressable
        key={o.value}
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
        onPress={() => {
          if (on) return
          Haptics.selectionAsync()
          onChange(o.value)
        }}
        style={[{ height: TABS_HEIGHT, justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: on ? colors.fg : 'transparent' }, fill && { flex: 1, alignItems: 'center' }]}
      >
        <Text style={{ fontSize: 15, fontWeight: on ? '700' : '500', color: on ? colors.fg : colors.muted }}>{o.label}</Text>
      </Pressable>
    )
  })
  if (fill) return <View style={{ flexDirection: 'row', paddingHorizontal: 12 }}>{tabs}</View>
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, gap: 22 }}>
      {tabs}
    </ScrollView>
  )
}

export const TABS_HEIGHT = 44

/** Dark blurred fill behind bars pinned under the header. */
export function BarBackdrop() {
  return (
    <>
      <BlurView tint="dark" intensity={40} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.85)' }]} />
    </>
  )
}

/** Pull-to-refresh control wired to an async refetch (shows the spinner only for user-initiated refreshes). */
export function usePullRefresh(refetch: () => Promise<unknown> | unknown) {
  const [refreshing, setRefreshing] = useState(false)
  return (
    <RefreshControl
      refreshing={refreshing}
      tintColor={colors.muted}
      onRefresh={async () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
        setRefreshing(true)
        try {
          await refetch()
        } finally {
          setRefreshing(false)
        }
      }}
    />
  )
}
