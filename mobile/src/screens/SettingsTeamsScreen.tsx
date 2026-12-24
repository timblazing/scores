import { useState } from 'react'
import { Page } from '@/components/Page'
import { SearchField } from '@/components/SearchField'
import { TeamPicker } from '@/components/TeamPicker'
import { useSettings } from '@/lib/settings'
import { useFollowingSky } from '@/lib/skies'

export default function SettingsTeamsScreen() {
  const { leagues } = useSettings()
  const [q, setQ] = useState('')
  return (
    <Page sky={useFollowingSky()} bar keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      <SearchField value={q} onChange={setQ} label="Search teams" />
      <TeamPicker leagues={leagues} query={q} />
    </Page>
  )
}
