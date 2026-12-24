import { SymbolView } from 'expo-symbols'
import { useMemo, useState } from 'react'
import { Pressable, View } from 'react-native'
import type { Game } from '@/lib/espn'
import { sentence, sideById, type LiveDrive } from '@/lib/football'
import { colors, ruled, sizes } from '@/theme'
import { Display, Empty, Logo, Muted, Rule, Tabs, Text } from '../ui'
import { CurrentDrive } from './CurrentDrive'
import { allDrives, isKeyPlay, playTitle, uniquePlays, type Drive } from './football'
import { periodLabel } from './teams'

type Any = any

export function Plays({ raw, game, drive }: { raw: Any; game: Game; drive?: LiveDrive }) {
  if (raw.plays?.length) return <BasketballPlays raw={raw} game={game} />
  if (raw.drives?.previous?.length || raw.drives?.current) return <FootballPlays raw={raw} game={game} drive={drive} />
  return <Empty>No plays yet.</Empty>
}

type Filter = 'all' | 'scoring' | 'key'

function FootballPlays({ raw, game, drive }: { raw: Any; game: Game; drive?: LiveDrive }) {
  const [filter, setFilter] = useState<Filter>('all')
  const drives = useMemo(() => allDrives(raw, game).reverse(), [raw, game])
  return (
    <View style={{ gap: 24 }}>
      {drive ? <CurrentDrive raw={raw} game={game} drive={drive} /> : null}
      <View>
        <Tabs
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'Drives' },
            { value: 'scoring', label: 'Scores' },
            { value: 'key', label: 'Key plays' },
          ]}
        />
        <Rule />
        {filter === 'all' ? <DriveList drives={drives} game={game} /> : null}
        {filter === 'scoring' ? <ScoringPlays raw={raw} drives={drives} game={game} /> : null}
        {filter === 'key' ? <KeyPlays drives={drives} game={game} /> : null}
      </View>
    </View>
  )
}

const clock = (p: Any) => `${periodLabel(p.period?.number)} ${p.clock?.displayValue ?? ''}`.trim()

/** Drives, newest first, that open to their plays. */
function DriveList({ drives, game }: { drives: Drive[]; game: Game }) {
  const [open, setOpen] = useState<string | null>(drives[0]?.id ?? null)
  return drives.map((d) => {
    const isOpen = open === d.id
    const last = d.plays.at(-1)
    return (
      <View key={d.id} style={ruled}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: isOpen }} onPress={() => setOpen(isOpen ? null : d.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
          <Logo src={sideById(game, d.teamId)?.logo} size={28} />
          <View style={{ flex: 1, gap: 1 }}>
            <Display numberOfLines={1}>{d.current ? 'Now' : d.title}</Display>
            <Muted size={sizes.small} numberOfLines={1}>
              {[periodLabel(d.period), d.description].filter(Boolean).join(', ')}
            </Muted>
          </View>
          {last ? (
            <Display color={d.isScore ? colors.ink : colors.mute}>
              {last.awayScore}–{last.homeScore}
            </Display>
          ) : null}
          <SymbolView name={isOpen ? 'chevron.up' : 'chevron.down'} size={12} tintColor={colors.mute} />
        </Pressable>
        {isOpen ? (
          <View style={{ gap: 12, paddingTop: 4, paddingBottom: 16, paddingLeft: 40 }}>
            {[...d.plays].reverse().map((p) => (
              <View key={p.id} style={{ gap: 1 }}>
                <Muted size={sizes.small}>{[p.start?.downDistanceText, clock(p)].filter(Boolean).join(', ')}</Muted>
                <Text strong={p.scoringPlay}>{p.text ?? sentence(p.type?.text ?? '')}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    )
  })
}

/** One play that stands by itself: whose it was, what happened, and the score after it. */
function PlayRow({ p, game, teamId, title, note }: { p: Any; game: Game; teamId?: string; title: string; note?: string }) {
  return (
    <View style={[{ flexDirection: 'row', gap: 12, paddingVertical: 10 }, ruled]}>
      <Logo src={sideById(game, teamId)?.logo} size={28} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <Display numberOfLines={1} style={{ flexShrink: 1 }}>
            {title}
          </Display>
          <Display color={p.scoringPlay === false ? colors.mute : colors.ink}>
            {p.awayScore}–{p.homeScore}
          </Display>
        </View>
        <Text>{p.text}</Text>
        <Muted size={sizes.small}>{[clock(p), note].filter(Boolean).join(', ')}</Muted>
      </View>
    </View>
  )
}

function ScoringPlays({ raw, drives, game }: { raw: Any; drives: Drive[]; game: Game }) {
  const plays: Any[] = [...(raw.scoringPlays ?? [])].reverse()
  if (!plays.length) return <Empty>No scores yet.</Empty>
  return plays.map((p) => (
    <PlayRow
      key={p.id}
      p={p}
      game={game}
      teamId={String(p.team?.id)}
      title={sentence(p.type?.text?.replace(/^(Passing|Rushing) /, '').replace(/ Good$/, '') ?? 'Score')}
      note={drives.find((d) => d.plays.some((x) => String(x.id) === String(p.id)))?.description}
    />
  ))
}

function KeyPlays({ drives, game }: { drives: Drive[]; game: Game }) {
  const plays = uniquePlays(drives.flatMap((d) => [...d.plays].reverse().map((p) => ({ ...p, scoringPlay: !!p.scoringPlay })))).filter(isKeyPlay)
  if (!plays.length) return <Empty>No key plays yet.</Empty>
  return plays.map((p) => (
    <PlayRow key={p.id} p={p} game={game} teamId={String(p.teamParticipants?.find((t: Any) => t.type === 'offense')?.id ?? p.start?.team?.id ?? '')} title={sentence(playTitle(p))} note={p.start?.downDistanceText} />
  ))
}

/** Basketball: every play in a period. */
function BasketballPlays({ raw, game }: { raw: Any; game: Game }) {
  const periods = [...new Set<number>(raw.plays.map((p: Any) => p.period?.number))].filter(Boolean)
  const [picked, setPeriod] = useState<string>()
  const [show, setShow] = useState<'all' | 'scores'>('all')
  const period = picked ?? String(periods.at(-1) ?? 1)
  const plays: Any[] = raw.plays.filter((p: Any) => String(p.period?.number) === period && (show === 'all' || p.scoringPlay)).reverse()
  return (
    <View>
      <Tabs value={period} onChange={setPeriod} options={periods.map((p) => ({ value: String(p), label: periodLabel(p) }))} />
      <Tabs
        value={show}
        onChange={setShow}
        options={[
          { value: 'all', label: 'All plays' },
          { value: 'scores', label: 'Scores' },
        ]}
      />
      <Rule />
      {plays.map((p) => (
        <View key={p.id} style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }, ruled]}>
          <Muted tnum size={sizes.small} style={{ width: 40 }}>
            {p.clock?.displayValue}
          </Muted>
          <Logo src={sideById(game, String(p.team?.id))?.logo} />
          <Text strong={p.scoringPlay} color={p.scoringPlay ? colors.ink : colors.mute} style={{ flex: 1 }}>
            {p.text}
          </Text>
          <Display color={p.scoringPlay ? colors.ink : colors.mute}>
            {p.awayScore}–{p.homeScore}
          </Display>
        </View>
      ))}
      {plays.length ? null : <Empty>No scores yet.</Empty>}
    </View>
  )
}
