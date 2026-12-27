import { useQueries } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { getTeams, LEAGUES, type LeagueId, type TeamLite } from '@/lib/espn'
import { toggleFavorite, useFavorites } from '@/lib/favorites'
import { nicknames } from '@/lib/nicknames'
import { colors, ruled, sizes } from '@/theme'
import { Empty, ErrorState, Loading, Logo, Rule, Tabs, Text } from './ui'

/** Shown first, by ESPN id. */
const POPULAR: [LeagueId, string][] = [
  ['cfb', '2641'], // Texas Tech
  ['nfl', '8'], // Lions
  ['nba', '24'], // Spurs
  ['nfl', '12'], // Chiefs
  ['nba', '13'], // Lakers
  ['cfb', '333'], // Alabama
  ['nfl', '6'], // Cowboys
  ['cfb', '61'], // Georgia
  ['nba', '2'], // Celtics
  ['nfl', '21'], // Eagles
  ['cfb', '194'], // Ohio State
  ['nba', '18'], // Knicks
]

const matches = (t: TeamLite, term: string) =>
  t.displayName.toLowerCase().includes(term) || t.abbr.toLowerCase() === term || nicknames(t.league, t.abbr).some((n) => n.startsWith(term))

/** Every team as a logo to tap: the popular ones, a league's, or whatever `query` finds. */
export function TeamPicker({ leagues, query }: { leagues: LeagueId[]; query: string }) {
  const results = useQueries({ queries: leagues.map((l) => ({ queryKey: ['teams', l], queryFn: () => getTeams(l), staleTime: Infinity })) })
  const [picked, setTab] = useState<'popular' | LeagueId>('popular')
  const tab = picked !== 'popular' && !leagues.includes(picked) ? 'popular' : picked
  const all = results.flatMap((r) => r.data ?? [])
  const term = query.trim().toLowerCase()
  const teams = term
    ? all.filter((t) => matches(t, term))
    : tab === 'popular'
      ? POPULAR.flatMap(([league, id]) => all.find((t) => t.league === league && t.id === id) ?? [])
      : all.filter((t) => t.league === tab)
  const failed = results.filter((r) => r.isError)

  return (
    <View>
      {term ? <View style={{ height: 14 }} /> : <Tabs value={tab} onChange={setTab} options={[{ value: 'popular', label: 'Popular' }, ...leagues.map((l) => ({ value: l, label: LEAGUES[l].name }))]} />}
      <View style={{ height: 8 }} />
      <Rule />
      {results.some((r) => r.isPending) ? <Loading /> : null}
      {failed.length ? <ErrorState error={failed[0].error} retry={() => failed.forEach((r) => r.refetch())} /> : null}
      {all.length && !teams.length ? <Empty>No teams match “{query.trim()}”.</Empty> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {teams.map((t, i) => (
          <Team key={t.league + t.id} team={t} last={i >= teams.length - (teams.length % 3 || 3)} />
        ))}
      </View>
    </View>
  )
}

/** `last` is every team in the grid's last row, which has no line under it. */
function Team({ team, last }: { team: TeamLite; last: boolean }) {
  const { isFav } = useFavorites()
  const on = isFav(team.league, team.id)
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={team.displayName}
      accessibilityState={{ selected: on }}
      onPress={() => {
        Haptics.selectionAsync()
        toggleFavorite({ league: team.league, id: team.id, abbr: team.abbr, name: team.displayName })
      }}
      style={{ width: '33.33%' }}
    >
      <View style={[{ alignItems: 'center', gap: 8, paddingTop: 16, paddingBottom: 10, opacity: on ? 1 : 0.62 }, !last && ruled]}>
        <Logo src={team.logo} size={60} />
        <View style={{ paddingBottom: 2, borderBottomWidth: 2, borderBottomColor: on ? colors.ink : 'transparent' }}>
          <Text strong size={sizes.small} numberOfLines={1}>
            {team.name}
          </Text>
        </View>
      </View>
    </Pressable>
  )
}
