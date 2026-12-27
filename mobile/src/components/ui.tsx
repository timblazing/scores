import { HStack, Host, Image as SUIImage, Menu, Picker, Text as SUIText } from '@expo/ui/swift-ui'
import { font, padding, tag } from '@expo/ui/swift-ui/modifiers'
import * as Haptics from 'expo-haptics'
import { Image } from 'expo-image'
import { Link, type Href } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { Children, isValidElement, useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react'
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text as RNText, useWindowDimensions, View, type StyleProp, type TextProps, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Path } from 'react-native-svg'
import { LEAGUE_TITLES, teamLogo, type LeagueId } from '@/lib/espn'
import { toggleFavorite, useFavorites, type Favorite } from '@/lib/favorites'
import { colors, fonts, GUTTER, ruledAbove, SECTION_GAP, sizes } from '@/theme'

interface TextLook {
  size?: number
  color?: string
}

/** Body text. `strong` is the heavier weight and `tnum` lines digits up in columns. */
export function Text({ style, tnum, strong, size = sizes.body, color = colors.ink, ...rest }: TextProps & TextLook & { tnum?: boolean; strong?: boolean }) {
  return <RNText {...rest} style={[{ color, fontSize: size, fontFamily: strong ? fonts.strong : fonts.text }, tnum && { fontVariant: ['tabular-nums'] }, style]} />
}

export const Muted = (props: Omit<Parameters<typeof Text>[0], 'color'>) => <Text {...props} color={colors.mute} />

/**
 * Names, scores, headings and the clock. The font's own line is 1.2 times its size, with room above for
 * accents; the margins take the extra back, so it lays out like a line as tall as its size.
 */
export function Display({ style, size = sizes.row, color = colors.ink, ...rest }: TextProps & TextLook) {
  return <RNText {...rest} style={[{ color, fontSize: size, marginVertical: -0.1 * size, fontFamily: fonts.display, textTransform: 'uppercase' }, style]} />
}

/**
 * A team's name in a list. A college whose name doesn't fit goes by its abbreviation. The name keeps its place
 * either way, so nothing beside it moves, and VoiceOver always reads it.
 */
export function FitName({ league, name, abbr, prefix = '', style }: { league: LeagueId; name: string; abbr?: string; prefix?: string; style?: StyleProp<ViewStyle> }) {
  const box = useRef<ComponentRef<typeof View>>(null)
  const whole = useRef<ComponentRef<typeof View>>(null)
  const [cut, setCut] = useState(false)
  const short = league === 'cfb' && !!abbr
  const measure = () => {
    if (box.current && whole.current) setCut(whole.current.getBoundingClientRect().width > box.current.getBoundingClientRect().width + 0.5)
  }
  // Before the first paint; later changes of width come through onLayout.
  useLayoutEffect(measure, [])
  const text = prefix + name
  return (
    <View ref={box} onLayout={measure} style={style}>
      <Display numberOfLines={1} style={{ opacity: short && cut ? 0 : 1 }}>
        {text}
      </Display>
      {short ? (
        <View accessibilityElementsHidden aria-hidden pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}>
          {cut ? <Display numberOfLines={1}>{prefix + abbr}</Display> : null}
          {/* The name at its full width, only to measure. */}
          <View style={{ position: 'absolute', width: 400, flexDirection: 'row', opacity: 0 }}>
            <View ref={whole} onLayout={measure}>
              <Display>{text}</Display>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  )
}

/** A team's logo. A missing one keeps its space. */
export function Logo({ src, size = 24, style }: { src?: string; size?: number; style?: StyleProp<ViewStyle> }) {
  if (!src) return <View style={[{ width: size, height: size }, style]} />
  return <Image source={src} style={[{ width: size, height: size }, style as object]} contentFit="contain" cachePolicy="memory-disk" recyclingKey={src} />
}

const LEAGUE_SYMBOLS = { nfl: 'football', cfb: 'graduationcap', nba: 'basketball' } as const

/** ESPN has no usable league logos for all three leagues, so choosing one shows an SF Symbol. */
export function LeagueIcon({ league, size = 22, color = colors.mute }: { league: LeagueId; size?: number; color?: string }) {
  return <SymbolView name={LEAGUE_SYMBOLS[league]} size={size} tintColor={color} />
}

/** A player's photo standing on the line below it. A missing one keeps its space. */
export function Headshot({ src, width = 44, height = 36 }: { src?: string; width?: number; height?: number }) {
  if (!src) return <View style={{ width, height }} />
  return <Image source={src} style={{ width, height }} contentFit="contain" contentPosition="bottom" cachePolicy="memory-disk" recyclingKey={src} />
}

/** A fantasy team's square picture. */
export function Avatar({ src, size = 26 }: { src?: string; size?: number }) {
  if (!src) return <View style={{ width: size, height: size, backgroundColor: colors.fill }} />
  return <Image source={src} style={{ width: size, height: size }} contentFit="cover" cachePolicy="memory-disk" recyclingKey={src} />
}

/** Starts every section: a small grey title with an optional note on the right. */
export function Heading({ title, note }: { title: string; note?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 16, paddingBottom: 4 }}>
      <Text strong accessibilityRole="header" color={colors.mute} style={{ flexShrink: 1 }}>
        {title}
      </Text>
      {typeof note === 'string' ? (
        <Muted size={sizes.small} numberOfLines={1} style={{ flexShrink: 1, textAlign: 'right' }}>
          {note}
        </Muted>
      ) : (
        note
      )}
    </View>
  )
}

export function Section({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <View>
      <Heading title={title} note={note} />
      {children}
    </View>
  )
}

/** Sections down a page. */
export const Sections = ({ children }: { children: ReactNode }) => <View style={{ gap: SECTION_GAP }}>{children}</View>

/** The rule over a list that has no heading of its own. */
export const Rule = () => <View style={{ height: 1, backgroundColor: colors.line }} />

/** Quiet text that does something: "Unfollow", "Clear", "See all". */
export function TextButton({ children, onPress, label, color = colors.mute, expanded }: { children: string; onPress: () => void; label?: string; color?: string; expanded?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded }} hitSlop={14} onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}>
      <Text strong size={sizes.small} color={color}>
        {children}
      </Text>
    </Pressable>
  )
}

/** `wide` fills its row, for the one button at the bottom of a page. */
export function Button({ children, onPress, primary, wide, disabled }: { children: string; onPress: () => void; primary?: boolean; wide?: boolean; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({ height: wide ? 50 : 36, flex: wide ? 1 : undefined, paddingHorizontal: 18, borderRadius: 99, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start', backgroundColor: primary ? colors.ink : colors.fill, opacity: pressed || disabled ? 0.5 : 1 })}
    >
      <Text strong size={wide ? sizes.tab : sizes.body} color={primary ? colors.ground : colors.ink}>
        {children}
      </Text>
    </Pressable>
  )
}

export const Empty = ({ children }: { children: ReactNode }) => <Muted style={{ paddingVertical: 16 }}>{children}</Muted>

export function Loading() {
  return (
    <View accessibilityLabel="Loading" style={{ paddingVertical: 48, alignItems: 'center' }}>
      <ActivityIndicator color={colors.mute} />
    </View>
  )
}

export function ErrorState({ error, retry, from = 'ESPN' }: { error: unknown; retry: () => void; from?: string }) {
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: colors.line, paddingVertical: 20 }}>
      <Text strong>Couldn’t load this from {from}.</Text>
      <Muted size={sizes.small} style={{ marginTop: 2, marginBottom: 16 }}>
        {error instanceof Error ? error.message : 'Check your connection and try again.'}
      </Muted>
      <Button onPress={retry}>Try again</Button>
    </View>
  )
}

/** Follow or unfollow a team: a success tap when following, a lighter one when unfollowing. */
export function toggleFollow(fav: Favorite, following?: boolean) {
  if (following) Haptics.selectionAsync()
  else Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
  toggleFavorite(fav)
}

/** Marks a followed team beside its name. */
export const FollowingStar = () => (
  <Text accessibilityLabel="Following" size={sizes.caption}>
    ★
  </Text>
)

/** Filled triangle pointing at the team with the ball. */
export function Possession({ point = 'left', height = 8 }: { point?: 'left' | 'right'; height?: number }) {
  return (
    <Svg accessibilityLabel="Has the ball" width={height * 0.75} height={height} viewBox="0 0 6 8">
      <Path d={point === 'left' ? 'M0 4 6 0v8z' : 'M6 4 0 0v8z'} fill={colors.ink} />
    </Svg>
  )
}

/** Native SwiftUI menu that reads "Label ⌄" and lists the options with a checkmark on the current one. */
export function HeaderMenu<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; short?: string }[] }) {
  const current = options.find((o) => o.value === value)
  return (
    <Host matchContents colorScheme="dark">
      <Menu
        label={
          <HStack spacing={8} modifiers={[padding({ vertical: 4 })]}>
            {/* SwiftUI finds a font by the name inside its file. */}
            <SUIText modifiers={[font({ family: 'SofiaSansExtraCondensed-Black', size: sizes.figure })]}>{(current?.short ?? current?.label ?? '').toUpperCase()}</SUIText>
            <SUIImage systemName="chevron.down" size={13} color={colors.ink} />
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

/** One choice in a set: page sections, teams, periods and views alike. Scrolls sideways when it's too wide. */
export function Tabs<T extends string>({ value, onChange, options, long }: { value: T; onChange: (v: T) => void; options: readonly { value: T; label: string }[]; long?: boolean }) {
  const { width } = useWindowDimensions()
  const [size, gap] = !long || width >= 390 ? [sizes.tab, 20] : width >= 360 ? [sizes.tab, 14] : [sizes.small, 8]
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -GUTTER, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: GUTTER, gap }}>
      {options.map((o) => {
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
            // The row is only as tall as its text, so the padding is what makes it easy to hit.
            style={{ paddingVertical: 10 }}
          >
            <View style={{ paddingBottom: 4, borderBottomWidth: 2, borderBottomColor: on ? colors.ink : 'transparent' }}>
              <Text strong size={size} color={on ? colors.ink : colors.mute}>
                {o.label}
              </Text>
            </View>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

/** The row under a page's top: its tabs, with an optional note at the right end. */
export const TabBar = ({ children, first }: { children: ReactNode; first?: boolean }) => <View style={{ marginTop: first ? 0 : 10, marginBottom: 8 }}>{children}</View>

/** Steps through weeks. */
export function Stepper({ label, onPrev, onNext }: { label: string; onPrev?: () => void; onNext?: () => void }) {
  const step = (name: 'chevron.left' | 'chevron.right', says: string, go?: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={says}
      disabled={!go}
      hitSlop={12}
      onPress={() => {
        Haptics.selectionAsync()
        go?.()
      }}
      style={{ width: 20, height: 28, alignItems: 'center', justifyContent: 'center', opacity: go ? 1 : 0.3 }}
    >
      <SymbolView name={name} size={16} weight="medium" tintColor={colors.ink} />
    </Pressable>
  )
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {step('chevron.left', 'Previous week', onPrev)}
      <Display>{label}</Display>
      {step('chevron.right', 'Next week', onNext)}
    </View>
  )
}

/** The big numbers at the top of a team or player page. */
export function Stats({ items }: { items: { value: string; label: string }[] }) {
  if (!items.length) return null
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
      {items.map((s) => (
        <View key={s.label} accessible style={{ flexShrink: 1 }}>
          <Display size={sizes.stat}>{s.value}</Display>
          <Muted size={sizes.caption} style={{ marginTop: 4 }}>
            {s.label}
          </Muted>
        </View>
      ))}
    </View>
  )
}

/** A list's rows, with a hairline between them and none after the last. */
export function Rows({ children }: { children: ReactNode }) {
  return Children.toArray(children).map((row, i) => (
    <View key={isValidElement(row) ? row.key : i} style={i ? ruledAbove : undefined}>
      {row}
    </View>
  ))
}

/** A fact: its name on the left, its value on the right. */
export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 24, paddingVertical: 11 }}>
      <Muted>{label}</Muted>
      <Text strong style={{ flexShrink: 1, textAlign: 'right' }}>
        {children}
      </Text>
    </View>
  )
}

/** Name over a second line, beside a picture. */
export function PersonText({ name, meta }: { name: string; meta?: string }) {
  return (
    <View style={{ flex: 1, gap: 1 }}>
      <Display numberOfLines={1}>{name}</Display>
      {meta ? (
        <Muted size={sizes.small} numberOfLines={1}>
          {meta}
        </Muted>
      ) : null}
    </View>
  )
}

export const personRow = { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, paddingVertical: 8 } as const

/** A player in a list, opening their page. `right` holds what else the list says about them. */
export function PlayerRow({ href, photo, name, meta, right, onPress }: { href: Href; photo?: string; name: string; meta?: string; right?: ReactNode; onPress?: () => void }) {
  return (
    <Link href={href} onPress={onPress} asChild>
      <Pressable>
        <View style={personRow}>
          <Headshot src={photo} />
          <PersonText name={name} meta={meta} />
          {right}
        </View>
      </Pressable>
    </Link>
  )
}

/** A team in a list, opening its page. A long press follows it too. */
export function TeamRow({ league, id, abbr, name, unfollow, onPress }: Favorite & { unfollow?: boolean; onPress?: () => void }) {
  const { isFav } = useFavorites()
  const on = isFav(league, id)
  const toggle = () => toggleFollow({ league, id, abbr, name }, on)
  return (
    <View style={personRow}>
      <Link href={`/team/${league}/${id}`} onPress={onPress} asChild>
        <Link.Trigger>
          <Pressable style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Logo src={teamLogo(league, abbr, 88, id)} size={36} style={{ marginHorizontal: 4 }} />
              <PersonText name={name} meta={LEAGUE_TITLES[league]} />
            </View>
          </Pressable>
        </Link.Trigger>
        <Link.Preview />
        <Link.Menu>
          <Link.MenuAction title={on ? 'Unfollow' : 'Follow'} icon={on ? 'star.slash' : 'star'} onPress={toggle} />
        </Link.Menu>
      </Link>
      <TextButton onPress={toggle} label={`${on ? 'Unfollow' : 'Follow'} ${name}`}>
        {on ? (unfollow ? 'Unfollow' : 'Following') : 'Follow'}
      </TextButton>
    </View>
  )
}

/** Out reads as lost, anything less certain as a warning. */
export const injuryTone = (status?: string) => (/out|reserve/i.test(status ?? '') ? colors.bad : colors.warn)

/** Pull-to-refresh control wired to an async refetch (shows the spinner only for user-initiated refreshes). */
export function usePullRefresh(refetch: () => Promise<unknown> | unknown) {
  const [refreshing, setRefreshing] = useState(false)
  const { top } = useSafeAreaInsets()
  return (
    <RefreshControl
      refreshing={refreshing}
      // White, since it spins over the sky, and below the status bar.
      tintColor={colors.ink}
      progressViewOffset={top}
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
