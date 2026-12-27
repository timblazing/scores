import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query'
import { Stack, useFocusEffect, useNavigation } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Keyboard, View, type TextInputInstance } from 'react-native'
import { Page } from '@/components/Page'
import { SearchField } from '@/components/SearchField'
import { Empty, Loading, PlayerRow, Rows, Section, Sections, TeamRow, TextButton, usePullRefresh } from '@/components/ui'
import { getTeams, headshot, LEAGUE_IDS, searchPlayers, type PlayerHit, type TeamLite } from '@/lib/espn'
import { useFavorites } from '@/lib/favorites'
import { nicknames } from '@/lib/nicknames'
import { addRecent, clearRecents, useRecents, type Recent } from '@/lib/recents'
import { useFollowingSky } from '@/lib/skies'

function scoreTeam(t: TeamLite, term: string) {
  const name = t.displayName.toLowerCase()
  const nicks = nicknames(t.league, t.abbr)
  if (t.abbr.toLowerCase() === term || t.name.toLowerCase() === term || nicks.includes(term)) return 3
  if (name.startsWith(term) || name.split(' ').some((w) => w.startsWith(term))) return 2
  if (term.length >= 3 && nicks.some((n) => n.startsWith(term))) return 2
  return term.length >= 4 && name.includes(term) ? 1 : 0
}

/** A team or player you can open, saved to Recent when you do. */
function RecentRow({ r }: { r: Recent }) {
  const open = () => addRecent(r)
  if (r.kind === 'team') return <TeamRow league={r.league} id={r.id} abbr={r.abbr} name={r.name} onPress={open} />
  // Players saved before the redesign have dots between the parts.
  return <PlayerRow href={`/player/${r.league}/${r.id}`} photo={headshot(r.league, r.id, 88)} name={r.name} meta={r.sub.replaceAll(' · ', ', ')} onPress={open} />
}

const asPlayer = (p: PlayerHit): Recent => ({ kind: 'player', league: p.league, id: p.id, name: p.name, sub: [p.team ?? 'Free agent', p.position].filter(Boolean).join(', '), headshot: p.headshot })

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

export default function SearchScreen() {
  const [q, setQ] = useState('')
  const navigation = useNavigation()
  const field = useRef<TextInputInstance>(null)
  const openedDetail = useRef(false)
  // Focus the field each time the tab is selected, but not when returning from a detail page.
  useFocusEffect(
    useCallback(() => {
      if (!openedDetail.current) field.current?.focus()
      return () => {
        openedDetail.current = (navigation.getState()?.routes.length ?? 0) > 1
      }
    }, [navigation]),
  )
  const { favs } = useFavorites()
  const recents = useRecents()
  const sky = useFollowingSky()
  const term = q.trim().toLowerCase()
  const debounced = useDebounced(term, 200)
  const teams = useQueries({ queries: LEAGUE_IDS.map((l) => ({ queryKey: ['teams', l], queryFn: () => getTeams(l), staleTime: Infinity })) })
  const players = useQuery({
    queryKey: ['search-players', debounced],
    queryFn: ({ signal }) => searchPlayers(debounced, signal),
    enabled: debounced.length >= 2,
    staleTime: 10 * 60_000,
    placeholderData: keepPreviousData,
  })
  const refresh = usePullRefresh(() => Promise.all(teams.map((r) => r.refetch())))

  const teamHits = !term
    ? []
    : teams
        .flatMap((r) => r.data ?? [])
        .map((t) => ({ t, s: scoreTeam(t, term) }))
        .filter((x) => x.s > 0)
        .sort((a, b) => b.s - a.s || a.t.displayName.localeCompare(b.t.displayName))
        .slice(0, 8)
        .map(({ t }): Recent => ({ kind: 'team', league: t.league, id: t.id, abbr: t.abbr, name: t.displayName }))
  const playerHits = term.length >= 2 && players.data ? players.data.slice(0, 10).map(asPlayer) : []
  const searching = term.length >= 2 && (debounced !== term || players.isFetching)
  const rows = (list: Recent[]) => (
    <Rows>
      {list.map((r) => (
        <RecentRow key={r.kind + r.league + r.id} r={r} />
      ))}
    </Rows>
  )

  return (
    <Page sky={sky} refreshControl={refresh} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      <Stack.Screen options={{ headerShown: false }} />
      <SearchField ref={field} value={q} onChange={setQ} label="Search teams and players">
        {q ? (
          <TextButton
            onPress={() => {
              setQ('')
              Keyboard.dismiss()
            }}
          >
            Cancel
          </TextButton>
        ) : null}
      </SearchField>
      <View style={{ height: 24 }} />
      <Sections>
        {teamHits.length ? <Section title="Teams">{rows(teamHits)}</Section> : null}
        {playerHits.length ? <Section title="Players">{rows(playerHits)}</Section> : null}
        {!term && favs.length ? (
          <Section title="Following">
            <Rows>
              {favs.map((f) => (
                <TeamRow key={f.league + f.id} {...f} />
              ))}
            </Rows>
          </Section>
        ) : null}
        {!term && recents.length ? (
          <Section title="Recent" note={<TextButton onPress={clearRecents}>Clear</TextButton>}>
            {rows(recents)}
          </Section>
        ) : null}
      </Sections>
      {searching && !playerHits.length ? <Loading /> : null}
      {!term && !favs.length && !recents.length ? <Empty>Teams and players in the NFL, college football and the NBA.</Empty> : null}
      {term && !searching && !teamHits.length && !playerHits.length ? <Empty>{players.isError ? 'Player search isn’t working right now. Teams still are.' : `No teams or players match “${q.trim()}”.`}</Empty> : null}
    </Page>
  )
}
