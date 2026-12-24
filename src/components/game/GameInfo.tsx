import type { Game } from '@/lib/espn'
import { dateTime } from '@/lib/format'
import { Fact, Section } from '../ui'

type Any = any

export function GameInfo({ raw, game }: { raw: Any; game: Game }) {
  const gi = raw.gameInfo ?? {}
  const v = gi.venue
  const where = [v?.address?.city, v?.address?.state].filter(Boolean).join(', ')
  const officials = (gi.officials ?? []).map((o: Any) => o.displayName).filter(Boolean)
  const items = [
    ['Event', game.note],
    ['Date', dateTime(game.date)],
    ['Venue', v?.fullName && [v.fullName, where].filter(Boolean).join(', ')],
    ['TV', game.broadcast],
    ['Weather', gi.weather && [gi.weather.temperature != null && `${gi.weather.temperature}°`, gi.weather.displayValue].filter(Boolean).join(' ')],
    ['Attendance', gi.attendance ? Number(gi.attendance).toLocaleString() : undefined],
    ['Officials', officials.join(', ')],
  ].filter(([, val]) => val)
  return (
    <Section title="Game info">
      <dl>
        {items.map(([k, val]) => (
          <Fact key={k} label={k}>
            {val}
          </Fact>
        ))}
      </dl>
    </Section>
  )
}
