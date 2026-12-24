import type { ReactNode } from 'react'
import { View } from 'react-native'
import { sizes } from '@/theme'
import { Display, Muted, Stats } from './ui'

/** The top of a team or player page: a picture, the name, a line about them and the season's big numbers. */
export function PageTop({ picture, name, meta, stats, children }: { picture: ReactNode; name: string; meta?: string; stats: { value: string; label: string }[]; children?: ReactNode }) {
  return (
    <View style={{ gap: 18 }}>
      <View style={{ alignItems: 'center' }}>
        {picture}
        <Display accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit size={sizes.title} style={{ marginTop: 6, textAlign: 'center' }}>
          {name}
        </Display>
        {meta ? (
          <Muted size={sizes.tab} style={{ marginTop: 6, textAlign: 'center' }}>
            {meta}
          </Muted>
        ) : null}
        {children}
      </View>
      <Stats items={stats} />
    </View>
  )
}

/** The name in the bar, once the big one has scrolled away. */
export const BarTitle = ({ children }: { children: string }) => (
  <Display numberOfLines={1} style={{ maxWidth: 200 }}>
    {children}
  </Display>
)
