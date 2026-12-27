import { Image } from 'expo-image'
import { View } from 'react-native'
import { img, type Game } from '@/lib/espn'
import { dateTime, dayDate } from '@/lib/format'
import { Fact, Rows, Section } from '../ui'

type Any = any

export function GameInfo({ raw, game }: { raw: Any; game: Game }) {
  const gi = raw.gameInfo ?? {}
  const v = gi.venue
  const where = [v?.address?.city, v?.address?.state].filter(Boolean).join(', ')
  const photo = v?.images?.find((i: Any) => i.rel?.includes('interior'))?.href ?? v?.images?.[0]?.href
  const facts: [string, string | undefined][] = [
    ['Event', game.note],
    ['Date', game.timeTBD ? `${dayDate(new Date(game.date))}, time TBD` : dateTime(game.date)],
    ['Venue', v?.fullName && [v.fullName, where].filter(Boolean).join(', ')],
    ['TV', game.broadcast],
    ['Weather', gi.weather && [gi.weather.temperature != null && `${gi.weather.temperature}°`, gi.weather.displayValue].filter(Boolean).join(' ')],
    ['Attendance', gi.attendance ? Number(gi.attendance).toLocaleString() : undefined],
    ['Officials', (gi.officials ?? []).map((o: Any) => o.displayName).filter(Boolean).join(', ')],
  ]
  return (
    <Section title="Game info">
      {photo ? (
        <View style={{ paddingTop: 12 }}>
          <Image source={img(photo, 800, 450)} contentFit="cover" style={{ aspectRatio: 16 / 9 }} />
        </View>
      ) : null}
      <Rows>
        {facts.map(([k, val]) =>
          val ? (
            <Fact key={k} label={k}>
              {val}
            </Fact>
          ) : null,
        )}
      </Rows>
    </Section>
  )
}
