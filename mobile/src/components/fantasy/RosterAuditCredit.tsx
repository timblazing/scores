import { Muted, Text } from '@/components/ui'
import { openUrl } from '@/lib/openUrl'
import { RA_URL } from '@/lib/rosteraudit'
import { colors, sizes } from '@/theme'

/** The credit RosterAudit's terms ask for wherever its numbers appear. */
export function RosterAuditCredit({ prefix = '' }: { prefix?: string }) {
  return (
    <Muted size={sizes.caption} style={{ marginTop: 12 }}>
      {prefix}
      <Text size={sizes.caption} color={colors.mute} style={{ textDecorationLine: 'underline' }} accessibilityRole="link" onPress={() => openUrl(RA_URL)}>
        Values by RosterAudit.com
      </Text>
    </Muted>
  )
}
