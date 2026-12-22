import { Image } from 'expo-image'
import { SymbolView, type SymbolViewProps } from 'expo-symbols'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import { img, type Game } from '@/lib/espn'
import { colors } from '@/theme'
import { Divider, Muted, Text } from '../ui'
import { Section } from './sections'

type Any = any

function weatherSymbol(condition = ''): SymbolViewProps['name'] {
  const c = condition.toLowerCase()
  if (/thunder|storm/.test(c)) return 'cloud.bolt.rain.fill'
  if (/snow|flurr|sleet/.test(c)) return 'cloud.snow.fill'
  if (/rain|shower|drizzle/.test(c)) return 'cloud.rain.fill'
  if (/fog|haze|mist/.test(c)) return 'cloud.fog.fill'
  if (/partly|mostly sunny|intermittent|some clouds/.test(c)) return 'cloud.sun.fill'
  if (/cloud|overcast/.test(c)) return 'cloud.fill'
  if (/clear|sunny|fair/.test(c)) return 'sun.max.fill'
  return 'thermometer.medium'
}

function InfoRow({ icon, children, right }: { icon: SymbolViewProps['name']; children: ReactNode; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 }}>
      <SymbolView name={icon} size={18} tintColor={colors.muted} style={{ width: 22 }} />
      <View style={{ flex: 1 }}>{children}</View>
      {right}
    </View>
  )
}

export function GameInfo({ raw, game }: { raw: Any; game: Game }) {
  const gi = raw.gameInfo ?? {}
  const v = gi.venue
  const where = [v?.address?.city, v?.address?.state].filter(Boolean).join(', ')
  const officials = (gi.officials ?? []).map((o: Any) => o.displayName).filter(Boolean)
  const photo = v?.images?.find((i: Any) => i.rel?.includes('interior'))?.href ?? v?.images?.[0]?.href
  const networks = (game.broadcast ?? '').split(/,\s*/).filter(Boolean)
  const w = gi.weather
  const when = new Date(game.date)
  const date = game.timeTBD
    ? `TBD, ${when.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}`
    : `${when.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}, ${when.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}`
  return (
    <Section title="Game information">
      <InfoRow icon="calendar">
        <Text style={{ fontSize: 14 }}>{date}</Text>
      </InfoRow>
      {v?.fullName ? (
        <>
          <Divider inset={50} />
          <InfoRow
            icon="mappin.and.ellipse"
            right={
              w?.temperature != null ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text tnum style={{ fontSize: 15, fontWeight: '600' }}>{w.temperature}°</Text>
                  <SymbolView name={weatherSymbol(w.conditionId ?? w.displayValue)} size={18} type="multicolor" />
                </View>
              ) : null
            }
          >
            <Text style={{ fontSize: 14, fontWeight: '600' }}>{v.fullName}</Text>
            {where ? <Muted style={{ fontSize: 13 }}>{where}</Muted> : null}
          </InfoRow>
        </>
      ) : null}
      {photo ? <Image source={img(photo, 800, 450)} contentFit="cover" style={{ marginHorizontal: 16, marginBottom: 12, aspectRatio: 16 / 9, borderRadius: 12 }} /> : null}
      {networks.length ? (
        <>
          <Divider inset={50} />
          <InfoRow icon="tv">
            <Text style={{ fontSize: 14, marginBottom: 6 }}>Where to Watch</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {networks.map((n) => (
                <Text key={n} style={{ fontSize: 11, fontWeight: '800', paddingHorizontal: 6, paddingVertical: 2, borderWidth: 1, borderColor: colors.faint, borderRadius: 3 }}>
                  {n}
                </Text>
              ))}
            </View>
          </InfoRow>
        </>
      ) : null}
      {gi.attendance ? (
        <>
          <Divider inset={50} />
          <InfoRow icon="person.3.fill">
            <Text style={{ fontSize: 14 }}>
              Attendance <Text style={{ fontSize: 14, color: colors.muted }}>{Number(gi.attendance).toLocaleString()}</Text>
            </Text>
          </InfoRow>
        </>
      ) : null}
      {officials.length ? (
        <>
          <Divider inset={50} />
          <InfoRow icon="flag.fill">
            <Text style={{ fontSize: 14 }}>Officials</Text>
            <Muted style={{ fontSize: 13 }}>{officials.join(', ')}</Muted>
          </InfoRow>
        </>
      ) : null}
    </Section>
  )
}
