import { openUrl } from '@/components/Article'
import { Muted, Text } from '@/components/ui'
import { RA_URL } from '@/lib/rosteraudit'
import { colors } from '@/theme'

/** The credit RosterAudit's terms ask for wherever its numbers appear. */
export function RosterAuditCredit({ prefix = '' }: { prefix?: string }) {
  return (
    <Muted style={{ fontSize: 11, color: colors.faint }}>
      {prefix}
      <Text style={{ fontSize: 11, color: colors.muted }} onPress={() => openUrl(RA_URL)}>
        Values by RosterAudit.com
      </Text>
    </Muted>
  )
}
