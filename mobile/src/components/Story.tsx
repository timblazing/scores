import { Pressable, View } from 'react-native'
import { ago } from '@/lib/format'
import { openUrl } from '@/lib/openUrl'
import { ROW, sizes } from '@/theme'
import { Muted, Text } from './ui'

/** A story: its headline and age. Opens in the in-app browser. */
export function Story({ headline, published, url }: { headline: string; published?: string; url?: string }) {
  return (
    <Pressable accessibilityRole="link" onPress={() => openUrl(url)}>
      <View style={{ flexDirection: 'row', gap: 20, paddingVertical: ROW }}>
        <Text strong style={{ flex: 1 }}>
          {headline}
        </Text>
        {published ? <Muted size={sizes.small}>{ago(published)}</Muted> : null}
      </View>
    </Pressable>
  )
}
