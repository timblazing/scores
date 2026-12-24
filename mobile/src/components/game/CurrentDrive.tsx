import { useQueries } from '@tanstack/react-query'
import { Link } from 'expo-router'
import { useMemo } from 'react'
import { Pressable, View } from 'react-native'
import { getRoster, headshot, type Game } from '@/lib/espn'
import type { LiveDrive } from '@/lib/football'
import { sizes } from '@/theme'
import { Headshot, Muted, PersonText, personRow, Section, Text } from '../ui'
import { Field } from './Field'
import { playPlayers, playTitle, rosterPositions, winAfter } from './football'

type Any = any

/** Team rosters, only for player positions under the last play. Cached for a day. */
function usePositions(game: Game) {
  const rosters = useQueries({
    queries: [game.away.id, game.home.id].map((id) => ({
      queryKey: ['roster', game.league, id],
      queryFn: () => getRoster(game.league, id),
      staleTime: 24 * 3600_000,
    })),
  })
  const a = rosters[0].data
  const h = rosters[1].data
  return useMemo(() => rosterPositions(h, rosterPositions(a, new Map())), [a, h])
}

/** The live drive on an animated field, then the last play and the players in it. */
export function CurrentDrive({ raw, game, drive }: { raw: Any; game: Game; drive: LiveDrive }) {
  const positions = usePositions(game)
  return (
    <Section title="Current drive" note={drive.description}>
      <View style={{ paddingTop: 4 }}>
        <Field game={game} drive={drive} />
      </View>
      {drive.last ? <LastPlay raw={raw} game={game} play={drive.last} positions={positions} /> : null}
    </Section>
  )
}

function LastPlay({ raw, game, play, positions }: { raw: Any; game: Game; play: Any; positions: Map<string, string> }) {
  const players = useMemo(() => playPlayers(raw, game, play, positions), [raw, game, play, positions])
  const win = winAfter(raw, game, String(play.id))
  return (
    <View>
      <View style={{ paddingVertical: 12, gap: 2 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <Text strong>
            {playTitle(play)} <Muted>{play.clock?.displayValue}</Muted>
          </Text>
          {win ? (
            <Muted size={sizes.small}>
              {win.side.name} {win.pct.toFixed(1)}% to win
            </Muted>
          ) : null}
        </View>
        <Muted>{String(play.text ?? '').replace(/^\(\d+:\d+\)\s*/, '')}</Muted>
      </View>
      {players.map((p) => (
        <Link key={p.id} href={`/player/${game.league}/${p.id}`} asChild>
          <Pressable>
            <View style={personRow}>
              <Headshot src={headshot(game.league, p.id, 80)} />
              <PersonText name={p.name} meta={[p.side.name, p.position].filter(Boolean).join(', ')} />
              {p.line ? <Muted size={sizes.small}>{p.line}</Muted> : null}
            </View>
          </Pressable>
        </Link>
      ))}
    </View>
  )
}
